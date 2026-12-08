import Conversation from "../models/Conversation.js";
import User from "../models/User.js";

/**
 * Earlier versions stored chats inside the user document as `chatSessions`,
 * with each turn split into a user message (`prompt`) and an assistant message (`response`).
 * On login, move any of those into Conversation documents, then drop the old field.
 */
export async function migrateLegacySessions(userId) {
  const raw = await User.collection.findOne(
    { _id: userId, chatSessions: { $exists: true } },
    { projection: { chatSessions: 1 } }
  );
  if (!raw) return;

  const docs = (raw.chatSessions || [])
    .map((s) => ({
      user: userId,
      title: (s.title || "Earlier chat").replace(/^["'\s]+|["'\s]+$/g, "").slice(0, 120) || "Earlier chat",
      mode: "mentor",
      messages: (s.messages || [])
        .map((m) =>
          m.role === "assistant"
            ? { role: "model", content: m.response || "", createdAt: m.timestamp }
            : { role: "user", content: m.prompt || "", createdAt: m.timestamp }
        )
        .filter((m) => m.content.trim()),
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }))
    .filter((c) => c.messages.length);

  if (docs.length) await Conversation.insertMany(docs, { timestamps: false });
  await User.collection.updateOne({ _id: userId }, { $unset: { chatSessions: "" } });
}
