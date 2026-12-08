import Conversation, { MODES } from "../models/Conversation.js";
import { badRequest, notFound } from "../utils/errors.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const findOwnConversation = async (userId, id) => {
  const conversation = await Conversation.findOne({ _id: id, user: userId });
  if (!conversation) throw notFound("That conversation doesn't exist or was deleted.");
  return conversation;
};

/** GET /conversations?q=  - sidebar list, newest first, pinned on top. Searches titles and message text. */
export const listConversations = async (req, res) => {
  const q = String(req.query.q ?? "").trim().slice(0, 100);
  const filter = { user: req.userId };
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: re }, { "messages.content": re }];
  }

  const conversations = await Conversation.find(filter)
    .sort({ pinned: -1, updatedAt: -1 })
    .limit(200)
    .select("title mode pinned updatedAt createdAt")
    .lean();

  res.json({ conversations: conversations.map(({ _id, ...c }) => ({ id: _id, ...c })) });
};

export const getConversation = async (req, res) => {
  const c = await findOwnConversation(req.userId, req.params.id);
  res.json({ conversation: serialize(c) });
};

/** PATCH /conversations/:id  - rename, pin/unpin, change mode. */
export const updateConversation = async (req, res) => {
  const c = await findOwnConversation(req.userId, req.params.id);
  const { title, pinned, mode } = req.body ?? {};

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

  // Renaming or pinning shouldn't move a chat to the top of "recent".
  await c.save({ timestamps: false });
  res.json({ conversation: serialize(c, { withMessages: false }) });
};

export const deleteConversation = async (req, res) => {
  const result = await Conversation.deleteOne({ _id: req.params.id, user: req.userId });
  if (!result.deletedCount) throw notFound("That conversation doesn't exist or was already deleted.");
  res.json({ msg: "Conversation deleted." });
};

export const deleteAllConversations = async (req, res) => {
  const { deletedCount } = await Conversation.deleteMany({ user: req.userId });
  res.json({ msg: "All conversations deleted.", deletedCount });
};

export const serialize = (c, { withMessages = true } = {}) => ({
  id: c._id,
  title: c.title,
  mode: c.mode,
  pinned: c.pinned,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
  ...(withMessages && {
    messages: c.messages.map((m) => ({
      id: m._id,
      role: m.role,
      content: m.content,
      mode: m.mode,
      stopped: m.stopped,
      createdAt: m.createdAt,
    })),
  }),
});
