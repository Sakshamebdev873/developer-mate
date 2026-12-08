import Conversation, { MODES } from "../models/Conversation.js";
import { badRequest } from "../utils/errors.js";
import { findOwnConversation, serialize } from "./conversationController.js";
import { describeGeminiError, generateTitle, streamReply } from "../services/gemini.js";

export const MAX_MESSAGE_LENGTH = 12000;

/**
 * POST /chat  { conversationId?, message?, mode?, regenerate? }
 *
 * Streams Dev Mate's reply as Server-Sent Events:
 *   meta   { conversation, userMessage }   once, before any text
 *   delta  { text }                        many times
 *   title  { title }                       once, for a new conversation
 *   done   { message }                     the saved reply
 *   error  { msg }                         if Gemini fails
 *
 * `regenerate: true` drops the last reply and answers the last user message again.
 * It also retries a message whose reply failed.
 */
export const sendMessage = async (req, res) => {
  const { conversationId, regenerate = false } = req.body ?? {};
  const message = String(req.body?.message ?? "").trim();
  const mode = req.body?.mode;

  if (mode !== undefined && !MODES.includes(mode)) throw badRequest("Unknown mode.");
  if (!regenerate && !message) throw badRequest("Type a message first.");
  if (message.length > MAX_MESSAGE_LENGTH) {
    throw badRequest(`Messages can be up to ${MAX_MESSAGE_LENGTH.toLocaleString()} characters. Try sending the most relevant part.`);
  }

  let conversation;
  let isNew = false;
  if (conversationId) {
    conversation = await findOwnConversation(req.userId, conversationId);
  } else {
    if (regenerate) throw badRequest("There's nothing to regenerate yet.");
    conversation = new Conversation({ user: req.userId, title: message.slice(0, 48) });
    isNew = true;
  }
  if (mode) conversation.mode = mode;

  if (regenerate) {
    while (conversation.messages.at(-1)?.role === "model") conversation.messages.pop();
    if (!conversation.messages.length) throw badRequest("There's nothing to regenerate yet.");
  } else {
    conversation.messages.push({ role: "user", content: message, mode: conversation.mode });
  }
  await conversation.save();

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

  // Stop generating when the person presses Stop or closes the tab.
  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });

  send("meta", {
    conversation: { ...serialize(conversation, { withMessages: false }), isNew },
    userMessage: { id: userMessage._id, role: "user", content: userMessage.content, createdAt: userMessage.createdAt },
  });

  const titlePromise = isNew ? generateTitle(message) : null;

  let text = "";
  let failure = null;
  try {
    for await (const chunk of streamReply({
      messages: conversation.messages,
      mode: conversation.mode,
      signal: controller.signal,
    })) {
      text += chunk;
      send("delta", { text: chunk });
    }
  } catch (err) {
    if (!controller.signal.aborted) {
      console.error("Gemini stream failed:", err.status ?? "", err.message);
      failure = err;
    }
  }

  const stopped = controller.signal.aborted;
  let reply = null;
  if (text.trim()) {
    conversation.messages.push({ role: "model", content: text, mode: conversation.mode, stopped: stopped || Boolean(failure) });
    reply = conversation.messages.at(-1);
  }
  if (titlePromise) conversation.title = await titlePromise;
  await conversation.save();

  if (titlePromise) send("title", { title: conversation.title });
  if (failure) send("error", { msg: describeGeminiError(failure) });
  else if (!reply && !stopped) send("error", { msg: "Gemini returned an empty reply. Try regenerating it." });

  send("done", {
    message: reply && {
      id: reply._id,
      role: "model",
      content: reply.content,
      mode: reply.mode,
      stopped: reply.stopped,
      createdAt: reply.createdAt,
    },
  });
  res.end();
};
