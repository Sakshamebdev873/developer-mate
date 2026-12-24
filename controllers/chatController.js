import Conversation, { HELP_LEVELS, MODES } from "../models/Conversation.js";
import { env } from "../config/env.js";
import { AppError, badRequest, conflict, forbidden } from "../utils/errors.js";
import { UNDER_18_MSG } from "./authController.js";
import { findOwnConversation, serialize, serializeMessage } from "./conversationController.js";
import { describeGeminiError, generateQuiz, generateTitle, streamReply } from "../services/gemini.js";
import { DEPTH_INSTRUCTIONS, leaksAnswer } from "../services/prompt.js";
import { knownConcepts, recurringConcepts } from "../services/learning.js";
import { addUsage, recordTokens, remainingToday, returnMessage, takeMessage } from "../services/usage.js";

export const MAX_MESSAGE_LENGTH = env.limits.maxMessageLength;
// A reply that runs longer than this is stopped, so an abandoned or looping reply can't run up cost.
const REPLY_TIMEOUT_MS = 4 * 60 * 1000;
// A chat marked "replying" for longer than this is treated as free again (the server may have restarted mid-reply).
const STALE_LOCK_MS = 5 * 60 * 1000;
const DEPTHS = Object.keys(DEPTH_INSTRUCTIONS);

/**
 * Marks the chat as "reply in progress", atomically. If another request (another tab) is already
 * streaming into it, refuse with 409 instead of letting two saves overwrite each other.
 */
async function claimConversation(userId, id) {
  const claimed = await Conversation.findOneAndUpdate(
    {
      _id: String(id),
      user: userId,
      deletedAt: null,
      $or: [{ replyingSince: null }, { replyingSince: { $lt: new Date(Date.now() - STALE_LOCK_MS) } }],
    },
    { $set: { replyingSince: new Date() } },
    { returnDocument: "after", timestamps: false }
  );
  if (claimed) return claimed;
  await findOwnConversation(userId, id); // 404 if it doesn't exist
  throw conflict("Dev Mate is still answering in this chat, maybe in another tab. Wait for it to finish, then try again.");
}

const release = (id) =>
  Conversation.updateOne({ _id: id }, { $unset: { replyingSince: "" } }, { timestamps: false }).catch(() => {});

/**
 * POST /chat  { conversationId?, message?, mode?, helpLevel?, regenerate?, depth?, editMessageId? }
 *
 * Streams Dev Mate's reply as Server-Sent Events:
 *   meta   { conversation, userMessage }   once, before any text
 *   delta  { text }                        many times
 *   reset  {}                              throw away the text so far (the reply is being rewritten)
 *   title  { title }                       once, for a new conversation (unless it was renamed meanwhile)
 *   error  { msg }                         if Gemini fails
 *   done   { message, remaining }          the saved reply, and messages left today
 *
 * `regenerate: true` drops the last reply and answers the last user message again (also "Try again"
 * after an error); if no new reply arrives, the old one is put back. With `depth: "simpler" | "deeper"` the new reply is simpler or more detailed.
 * `editMessageId` replaces that user message with `message`, drops everything after it, and answers it.
 */
export const sendMessage = async (req, res) => {
  const { conversationId, regenerate = false, editMessageId, depth } = req.body ?? {};
  const message = String(req.body?.message ?? "").trim();
  const { mode, helpLevel } = req.body ?? {};

  if (mode !== undefined && !MODES.includes(mode)) throw badRequest("Unknown mode.");
  if (helpLevel !== undefined && !HELP_LEVELS.includes(helpLevel)) throw badRequest("Unknown help level.");
  if (depth !== undefined && (!regenerate || !DEPTHS.includes(depth))) throw badRequest("Unknown reply depth.");
  if (editMessageId && !conversationId) throw badRequest("There's no message to edit.");
  if ((!regenerate || editMessageId) && !message) throw badRequest("Type a message first.");
  if (message.length > MAX_MESSAGE_LENGTH) {
    throw badRequest(`Messages can be up to ${MAX_MESSAGE_LENGTH.toLocaleString()} characters. Try sending the most relevant part.`);
  }

  // Gemini's terms allow adults only, so nothing reaches Gemini until the person has confirmed.
  if (!req.user.ageConfirmedAt) throw forbidden(UNDER_18_MSG);

  let conversation;
  let isNew = false;
  if (conversationId) {
    conversation = await claimConversation(req.userId, conversationId);
  } else {
    if (regenerate) throw badRequest("There's nothing to regenerate yet.");
    conversation = new Conversation({
      user: req.userId,
      title: message.slice(0, 48),
      helpLevel: req.user.profile?.defaultHelp ?? "show",
      replyingSince: new Date(),
    });
    isNew = true;
  }

  let remaining;
  const replaced = []; // replies a regenerate drops, kept in case no new one arrives
  try {
    if (mode) conversation.mode = mode;
    if (helpLevel) conversation.helpLevel = helpLevel;

    if (editMessageId) {
      const index = conversation.messages.findIndex((m) => String(m._id) === String(editMessageId));
      if (index === -1 || conversation.messages[index].role !== "user") throw badRequest("You can only edit your own messages.");
      const edited = conversation.messages[index];
      edited.content = message;
      edited.mode = conversation.mode;
      edited.edited = true;
      conversation.messages.splice(index + 1);
    } else if (regenerate) {
      while (conversation.messages.at(-1)?.role === "model") replaced.unshift(conversation.messages.pop().toObject());
      if (!conversation.messages.length) throw badRequest("There's nothing to regenerate yet.");
    } else {
      conversation.messages.push({ role: "user", content: message, mode: conversation.mode });
    }

    // Count it against today's quota only once the request is known to be valid.
    remaining = await takeMessage(req.userId);
    // The user message is saved before Gemini is called, so a failed reply never loses what they typed.
    await conversation.save();
  } catch (err) {
    if (!isNew) await release(conversation._id);
    throw err;
  }

  const userMessage = conversation.messages.at(-1);

  // --- open the event stream ---
  res.status(200).set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  const send = (event, data) => {
    if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  // A comment line every 15s keeps proxies and load balancers (which often cut idle
  // connections after 60–100s) from closing the stream while Gemini is slow to start.
  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(": ping\n\n");
  }, 15_000);

  // Stop generating when the person presses Stop or closes the tab, or when the reply takes too long.
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REPLY_TIMEOUT_MS);
  res.on("close", () => {
    clearInterval(heartbeat);
    if (!res.writableEnded) controller.abort();
  });

  send("meta", {
    conversation: { ...serialize(conversation, { withMessages: false }), isNew },
    userMessage: serializeMessage(userMessage),
  });

  const titlePromise = isNew ? generateTitle(message) : null;
  const level = conversation.helpLevel;
  const recurring = await recurringConcepts(req.userId, conversation._id);

  let text = "";
  let failure = null;
  let retried = false;
  let usage = null;
  let modelVersion;
  let truncated = false;

  // At Nudge and Hint the prompt asks for no solution code, but prompts alone leak (CS50 reports up
  // to a quarter of the time). If a long code block starts to appear, throw that draft away and try
  // once more with a stricter reminder. The client clears the draft on `reset`.
  for (let attempt = 0; attempt < 2; attempt++) {
    const attemptController = new AbortController();
    const forward = () => attemptController.abort();
    controller.signal.addEventListener("abort", forward);
    const info = {};
    let restart = false;
    try {
      for await (const chunk of streamReply({
        messages: conversation.messages,
        mode: conversation.mode,
        helpLevel: level,
        profile: req.user.profile,
        recurring,
        depth,
        strict: attempt > 0,
        signal: attemptController.signal,
        info,
      })) {
        text += chunk;
        if (attempt === 0 && leaksAnswer(text, level)) {
          restart = true;
          attemptController.abort();
          break;
        }
        send("delta", { text: chunk });
      }
    } catch (err) {
      if (!attemptController.signal.aborted) {
        console.error("Gemini stream failed:", err.status ?? "", err.message);
        failure = err;
      }
    } finally {
      controller.signal.removeEventListener("abort", forward);
    }
    usage = addUsage(usage, info.usage);
    modelVersion = info.model ?? modelVersion;
    truncated = Boolean(info.truncated);
    if (!restart || controller.signal.aborted) break;
    retried = true;
    text = "";
    send("reset", {});
  }
  clearTimeout(timeout);
  if (timedOut) failure = { timedOut: true };

  const stopped = controller.signal.aborted && !timedOut;
  const written = Boolean(text.trim());
  let errorMsg = null;
  if (failure) errorMsg = describeGeminiError(failure);
  else if (!written && !stopped) errorMsg = "Gemini returned an empty reply. Try regenerating it.";

  let reply = null;
  if (written) {
    conversation.messages.push({
      role: "model",
      content: text,
      mode: conversation.mode,
      helpLevel: level,
      model: modelVersion,
      stopped: stopped || truncated || Boolean(failure),
      usage: usage ?? undefined,
      retried: retried || undefined,
      leaked: (retried && leaksAnswer(text, level)) || undefined,
    });
    reply = conversation.messages.at(-1);
  } else if (replaced.length) {
    conversation.messages.push(...replaced);
    reply = conversation.messages.at(-1);
  }
  conversation.replyingSince = undefined;
  try {
    await conversation.save();
  } catch (err) {
    console.error("Couldn't save the reply:", err.message);
    await release(conversation._id);
    errorMsg ??= "Dev Mate couldn't save this reply. Try again.";
    reply = null;
  }
  await recordTokens(req.userId, usage);
  // Nothing was written and it's not their doing, so it doesn't count.
  if (errorMsg && !written && !failure?.blocked) remaining = await returnMessage(req.userId);

  // The reply is saved and the chat is free by now, so a slow title holds nothing up. Matching on the
  // first title keeps one the learner typed in the meantime.
  if (titlePromise) {
    const title = await titlePromise;
    const result = await Conversation.updateOne(
      { _id: conversation._id, title: conversation.title },
      { $set: { title } },
      { timestamps: false }
    ).catch((err) => console.error("Couldn't save the title:", err.message));
    if (result?.matchedCount) send("title", { title });
  }
  if (errorMsg) send("error", { msg: errorMsg });

  send("done", { message: reply && serializeMessage(reply), remaining });
  clearInterval(heartbeat);
  res.end();
};

/** GET /chat/usage: messages used and left today. */
export const getUsage = async (req, res) => {
  res.json(await remainingToday(req.userId));
};

/**
 * POST /chat/quiz  { conversationId, messageId }: "Check my understanding". Writes one multiple-choice
 * question about a reply and saves it on that reply, so asking again returns the same question.
 */
export const createQuiz = async (req, res) => {
  const { conversationId, messageId } = req.body ?? {};
  if (!conversationId || !messageId) throw badRequest("Pick a reply to be quizzed on.");
  if (!req.user.ageConfirmedAt) throw forbidden(UNDER_18_MSG);

  const conversation = await findOwnConversation(req.userId, conversationId);
  const index = conversation.messages.findIndex((m) => String(m._id) === String(messageId));
  const reply = conversation.messages[index];
  if (!reply || reply.role !== "model" || !reply.content.trim()) throw badRequest("Pick one of Dev Mate's replies.");
  if (reply.quiz?.question) return res.json({ message: serializeMessage(reply) });

  const question = conversation.messages
    .slice(0, index)
    .reverse()
    .find((m) => m.role === "user")?.content;

  const remaining = await takeMessage(req.userId);
  let quiz;
  try {
    quiz = await generateQuiz({
      question: question ?? "",
      reply: reply.content,
      profile: req.user.profile,
      known: await knownConcepts(req.userId),
    });
  } catch (err) {
    console.error("Quiz generation failed:", err.status ?? "", err.message);
    if (!err.blocked) await returnMessage(req.userId);
    throw new AppError(err.status || err.blocked ? describeGeminiError(err) : "Dev Mate couldn't write a question for this one. Try again.", 502);
  }
  recordTokens(req.userId, quiz.usage);

  // Re-read and set only the quiz, so this doesn't overwrite a reply that streamed in meanwhile.
  await Conversation.updateOne(
    { _id: conversation._id, "messages._id": reply._id },
    { $set: { "messages.$.quiz": { question: quiz.question, choices: quiz.choices, answer: quiz.answer, explanation: quiz.explanation, concept: quiz.concept } } },
    { timestamps: false }
  );
  reply.quiz = quiz;
  res.json({ message: serializeMessage(reply), remaining });
};
