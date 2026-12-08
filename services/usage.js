import Usage, { today } from "../models/Usage.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

const upsert = { upsert: true, new: true, setDefaultsOnInsert: true };

/** How many messages the learner has left today, or null when there is no daily limit. */
export async function remainingToday(userId) {
  const limit = env.limits.dailyMessages;
  if (!limit) return { used: null, limit: null, remaining: null };
  const doc = await Usage.findOne({ user: userId, day: today() }).lean();
  const used = doc?.messages ?? 0;
  return { used, limit, remaining: Math.max(0, limit - used) };
}

/**
 * Counts one message against the learner's daily quota, or throws a 429 if they've used it up.
 * Also refuses when the global daily token cap is reached. Call before anything reaches Gemini.
 */
export async function takeMessage(userId) {
  const day = today();
  const { globalDailyTokens, dailyMessages } = env.limits;

  if (globalDailyTokens) {
    const total = await Usage.findOne({ user: null, day }).lean();
    if (total && total.inputTokens + total.outputTokens >= globalDailyTokens) {
      throw new AppError("Dev Mate has reached its limit for today. It will be back tomorrow (UTC).", 503);
    }
  }

  if (!dailyMessages) {
    await Usage.findOneAndUpdate({ user: userId, day }, { $inc: { messages: 1 } }, upsert);
    return null;
  }

  // Take a message only while under the limit, in one atomic step, so two tabs can't both take the last one.
  try {
    const doc = await Usage.findOneAndUpdate(
      { user: userId, day, messages: { $lt: dailyMessages } },
      { $inc: { messages: 1 } },
      upsert
    );
    return Math.max(0, dailyMessages - doc.messages);
  } catch (err) {
    // The filter didn't match (limit reached), so the upsert tried to insert a duplicate (user, day).
    if (err?.code === 11000) {
      throw new AppError(
        `You've used today's ${dailyMessages} messages. They reset at midnight UTC. Meanwhile, try the last fix yourself: that's where the learning happens.`,
        429
      );
    }
    throw err;
  }
}

/** Records the tokens a reply used, for the learner and for the global total. Never throws. */
export async function recordTokens(userId, usage) {
  if (!usage) return;
  const inc = { inputTokens: usage.input ?? 0, outputTokens: (usage.output ?? 0) + (usage.thoughts ?? 0) };
  const day = today();
  await Promise.all([
    Usage.updateOne({ user: userId, day }, { $inc: inc }, { upsert: true }),
    Usage.updateOne({ user: null, day }, { $inc: inc }, { upsert: true }),
  ]).catch((err) => console.error("Couldn't record token usage:", err.message));
}

/** Adds two usage records (for a reply that took two attempts). */
export const addUsage = (a, b) => {
  if (!a) return b;
  if (!b) return a;
  return {
    input: a.input + b.input,
    output: a.output + b.output,
    thoughts: a.thoughts + b.thoughts,
    cached: a.cached + b.cached,
  };
};
