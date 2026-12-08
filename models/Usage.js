import mongoose from "mongoose";

/**
 * Gemini use per learner per UTC day. The document with `user: null` holds the total for everyone,
 * which the global daily token cap checks.
 */
const UsageSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  day: { type: String, required: true }, // YYYY-MM-DD, UTC
  messages: { type: Number, default: 0 },
  inputTokens: { type: Number, default: 0 },
  outputTokens: { type: Number, default: 0 },
});

UsageSchema.index({ user: 1, day: 1 }, { unique: true });

export const today = () => new Date().toISOString().slice(0, 10);

export default mongoose.model("Usage", UsageSchema);
