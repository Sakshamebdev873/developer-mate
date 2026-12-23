import mongoose from "mongoose";

export const MODES = ["mentor", "debug", "explain", "review"];
// How much of the answer Dev Mate gives, from least to most. See HELP_INSTRUCTIONS in services/gemini.js.
export const HELP_LEVELS = ["nudge", "hint", "fill", "show"];
export const FEEDBACK_REASONS = ["too-long", "too-hard", "wrong", "gave-away", "other"];

// Soft-deleted chats are removed for good after this long.
const PURGE_AFTER_SECONDS = 30 * 24 * 60 * 60;

const QuizSchema = new mongoose.Schema(
  {
    question: String,
    choices: [String],
    answer: Number,
    explanation: String,
    // the choice the learner picked, once they answer
    picked: Number,
    // the one concept the question checks, for the "What you've learned" page
    concept: String,
  },
  { _id: false }
);

// "What did I learn?": a short summary of the chat, and the concepts it was about.
const RecapSchema = new mongoose.Schema(
  {
    learned: String,
    mistake: String,
    fix: String,
    practise: String,
    concepts: { type: [String], default: undefined },
    // Language the code was in, when an exercise can be written in it.
    language: String,
    // The last reply it covers. A newer reply means the recap is out of date.
    messageId: mongoose.Schema.Types.ObjectId,
    createdAt: Date,
  },
  { _id: false }
);

const MessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "model"], required: true },
    content: { type: String, default: "" },
    mode: { type: String, enum: MODES },
    helpLevel: { type: String, enum: HELP_LEVELS },
    // the Gemini model version that wrote a reply, so quality changes can be traced to a model
    model: { type: String },
    // true when the person stopped generation before the reply finished
    stopped: { type: Boolean, default: false },
    // true when the learner edited this message and resent it
    edited: { type: Boolean },
    // Tokens Gemini reported for this reply (all attempts). Tells you what a learner costs.
    usage: {
      input: Number,
      output: Number,
      thoughts: Number,
      cached: Number,
    },
    // At Nudge/Hint the server retries a reply that contains a long code block once.
    // `retried` marks that it happened; `leaked` that the retry still gave too much code.
    retried: { type: Boolean },
    leaked: { type: Boolean },
    feedback: {
      rating: { type: String, enum: ["up", "down"] },
      reason: { type: String, enum: FEEDBACK_REASONS },
      at: Date,
    },
    quiz: { type: QuizSchema },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const ConversationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, default: "New chat", trim: true, maxlength: 120 },
    mode: { type: String, enum: MODES, default: "mentor" },
    helpLevel: { type: String, enum: HELP_LEVELS, default: "show" },
    pinned: { type: Boolean, default: false },
    messages: [MessageSchema],
    recap: { type: RecapSchema },
    // Set while a reply is streaming. A second send to the same chat (another tab) is refused until it clears.
    replyingSince: { type: Date },
    // Soft delete, so "Delete" can be undone. A TTL index removes the chat after 30 days.
    deletedAt: { type: Date },
  },
  { timestamps: true }
);

ConversationSchema.index({ user: 1, pinned: -1, updatedAt: -1 });
ConversationSchema.index({ deletedAt: 1 }, { expireAfterSeconds: PURGE_AFTER_SECONDS });
// Sidebar search. A text index matches whole words (and their stems) instead of scanning every message.
ConversationSchema.index({ title: "text", "messages.content": "text" }, { weights: { title: 5 }, name: "search" });

export default mongoose.model("Conversation", ConversationSchema);
