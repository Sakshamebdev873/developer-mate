import Conversation, { FEEDBACK_REASONS, HELP_LEVELS, MODES } from "../models/Conversation.js";
import { badRequest, notFound } from "../utils/errors.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LIST_FIELDS = "title mode helpLevel pinned updatedAt createdAt";

// Ids can come from a JSON body, so make sure they're strings and not query operators.
export const findOwnConversation = async (userId, id) => {
  const conversation = await Conversation.findOne({ _id: String(id), user: userId, deletedAt: null });
  if (!conversation) throw notFound("That conversation doesn't exist or was deleted.");
  return conversation;
};

/**
 * GET /conversations?q=  - sidebar list, newest first, pinned on top.
 * Search matches titles by substring (so it works while typing) and message text through the text
 * index (whole words and their stems), instead of a regex scan over every message.
 */
export const listConversations = async (req, res) => {
  const q = String(req.query.q ?? "").trim().slice(0, 100);
  const base = { user: req.userId, deletedAt: null };

  let filter = base;
  if (q) {
    const [byTitle, byText] = await Promise.all([
      Conversation.find({ ...base, title: new RegExp(escapeRegex(q), "i") }).select("_id").limit(200).lean(),
      Conversation.find({ ...base, $text: { $search: q } }).select("_id").limit(200).lean(),
    ]);
    filter = { _id: { $in: [...byTitle, ...byText].map((c) => c._id) } };
  }

  const conversations = await Conversation.find(filter).sort({ pinned: -1, updatedAt: -1 }).limit(200).select(LIST_FIELDS).lean();
  res.json({ conversations: conversations.map(({ _id, ...c }) => ({ id: _id, ...c })) });
};

export const getConversation = async (req, res) => {
  const c = await findOwnConversation(req.userId, req.params.id);
  res.json({ conversation: serialize(c) });
};

/** PATCH /conversations/:id  - rename, pin/unpin, change mode or help level. */
export const updateConversation = async (req, res) => {
  const c = await findOwnConversation(req.userId, req.params.id);
  const { title, pinned, mode, helpLevel } = req.body ?? {};

  if (title !== undefined) {
    const t = String(title).trim();
    if (!t) throw badRequest("A title can't be empty.");
    c.title = t.slice(0, 120);
  }
  if (pinned !== undefined) c.pinned = Boolean(pinned);
  if (mode !== undefined) {
    if (!MODES.includes(mode)) throw badRequest("Unknown mode.");
    c.mode = mode;
  }
  if (helpLevel !== undefined) {
    if (!HELP_LEVELS.includes(helpLevel)) throw badRequest("Unknown help level.");
    c.helpLevel = helpLevel;
  }

  // Renaming or pinning shouldn't move a chat to the top of "recent".
  await c.save({ timestamps: false });
  res.json({ conversation: serialize(c, { withMessages: false }) });
};

/** DELETE /conversations/:id  - soft delete, so the client can offer Undo. Purged after 30 days. */
export const deleteConversation = async (req, res) => {
  const result = await Conversation.updateOne(
    { _id: req.params.id, user: req.userId, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { timestamps: false }
  );
  if (!result.matchedCount) throw notFound("That conversation doesn't exist or was already deleted.");
  res.json({ msg: "Conversation deleted." });
};

/** POST /conversations/:id/restore  - undo a delete. */
export const restoreConversation = async (req, res) => {
  const c = await Conversation.findOneAndUpdate(
    { _id: req.params.id, user: req.userId, deletedAt: { $ne: null } },
    { $unset: { deletedAt: "" } },
    { returnDocument: "after", timestamps: false }
  );
  if (!c) throw notFound("That conversation can't be restored any more.");
  res.json({ conversation: serialize(c, { withMessages: false }) });
};

/** "Delete all chats" is permanent: the confirmation says so, and there's no undo for it. */
export const deleteAllConversations = async (req, res) => {
  const { deletedCount } = await Conversation.deleteMany({ user: req.userId });
  res.json({ msg: "All conversations deleted.", deletedCount });
};

const findOwnMessage = (c, messageId) => {
  const message = c.messages.id(messageId);
  if (!message) throw notFound("That message doesn't exist.");
  return message;
};

/** PATCH /conversations/:id/messages/:messageId/feedback  { rating: up|down|null, reason? } */
export const setFeedback = async (req, res) => {
  const { rating = null, reason } = req.body ?? {};
  if (rating !== null && rating !== "up" && rating !== "down") throw badRequest("Rating must be up or down.");
  if (reason !== undefined && reason !== null && !FEEDBACK_REASONS.includes(reason)) throw badRequest("Unknown reason.");

  const c = await findOwnConversation(req.userId, req.params.id);
  const message = findOwnMessage(c, req.params.messageId);
  if (message.role !== "model") throw badRequest("You can only rate Dev Mate's replies.");
  message.feedback = rating ? { rating, reason: rating === "down" ? reason ?? undefined : undefined, at: new Date() } : undefined;
  await c.save({ timestamps: false });
  res.json({ message: serializeMessage(message) });
};

/** PATCH /conversations/:id/messages/:messageId/quiz  { picked }: records the learner's answer. */
export const answerQuiz = async (req, res) => {
  const picked = Number(req.body?.picked);
  const c = await findOwnConversation(req.userId, req.params.id);
  const message = findOwnMessage(c, req.params.messageId);
  if (!message.quiz) throw badRequest("This reply has no question yet.");
  if (!Number.isInteger(picked) || picked < 0 || picked >= message.quiz.choices.length) throw badRequest("Pick one of the choices.");
  if (message.quiz.picked == null) {
    message.quiz.picked = picked;
    await c.save({ timestamps: false });
  }
  res.json({ message: serializeMessage(message) });
};

export const serializeMessage = (m) => ({
  id: m._id,
  role: m.role,
  content: m.content,
  mode: m.mode,
  helpLevel: m.helpLevel,
  stopped: m.stopped,
  edited: m.edited || undefined,
  feedback: m.feedback?.rating ? { rating: m.feedback.rating, reason: m.feedback.reason } : undefined,
  quiz: m.quiz?.question
    ? {
        question: m.quiz.question,
        choices: m.quiz.choices,
        picked: m.quiz.picked ?? null,
        // The answer is only sent once they've picked, so it can't be read from the network tab first.
        ...(m.quiz.picked != null && { answer: m.quiz.answer, explanation: m.quiz.explanation }),
      }
    : undefined,
  createdAt: m.createdAt,
});

export const serializeRecap = (r) => ({
  learned: r.learned,
  mistake: r.mistake || undefined,
  fix: r.fix || undefined,
  practise: r.practise || undefined,
  concepts: r.concepts ?? [],
  language: r.language || undefined,
  messageId: r.messageId,
  createdAt: r.createdAt,
});

export const serialize = (c, { withMessages = true } = {}) => ({
  id: c._id,
  title: c.title,
  mode: c.mode,
  helpLevel: c.helpLevel,
  pinned: c.pinned,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
  ...(withMessages && {
    messages: c.messages.map(serializeMessage),
    recap: c.recap?.learned ? serializeRecap(c.recap) : undefined,
  }),
});
