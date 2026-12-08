import mongoose from "mongoose";

export const MODES = ["mentor", "debug", "explain", "review"];

const MessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "model"], required: true },
    content: { type: String, default: "" },
    mode: { type: String, enum: MODES },
    // true when the person stopped generation before the reply finished
    stopped: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const ConversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, default: "New chat", trim: true, maxlength: 120 },
    mode: { type: String, enum: MODES, default: "mentor" },
    pinned: { type: Boolean, default: false },
    messages: [MessageSchema],
  },
  { timestamps: true }
);

ConversationSchema.index({ user: 1, pinned: -1, updatedAt: -1 });

export default mongoose.model("Conversation", ConversationSchema);
