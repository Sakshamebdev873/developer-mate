import Usage, { today } from "../models/Usage.js";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

const upsert = { upsert: true, returnDocument: "after", setDefaultsOnInsert: true };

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
  const take = async () => {
    const doc = await Usage.findOneAndUpdate(
      { user: userId, day, messages: { $lt: dailyMessages } },
      { $inc: { messages: 1 } },
      upsert
    );
    return Math.max(0, dailyMessages - doc.messages);
  };
  // A duplicate (user, day) means the filter didn't match and the upsert tried to insert. Either the
  // limit is reached, or another request created today's record a moment ago: a second try tells which.
  const isDuplicate = (err) => err?.code === 11000;
  try {
    return await take().catch((err) => (isDuplicate(err) ? take() : Promise.reject(err)));
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    throw new AppError(
      `You've used today's ${dailyMessages} messages. They reset at midnight UTC. Meanwhile, try the last fix yourself: that's where the learning happens.`,
      429
    );
  }
}

/**
 * Gives back a message taken for something Gemini then failed to write. Not for refusals, which are
 * an answer. Returns the messages left today, or null with no limit. Never throws.
 */
export async function returnMessage(userId) {
  try {
    await Usage.updateOne({ user: userId, day: today(), messages: { $gt: 0 } }, { $inc: { messages: -1 } });
    return (await remainingToday(userId)).remaining;
  } catch (err) {
    console.error("Couldn't give a message back:", err.message);
    return null;
  }
}

/** Records the tokens a reply used, for the learner and for the global total. Never throws. */
export async function recordTokens(userId, usage) {
  if (!usage) return;
  const inc = { inputTokens: usage.input ?? 0, outputTokens: (usage.output ?? 0) + (usage.thoughts ?? 0) };
  const day = today();
  await Promise.all([
    // No upsert: takeMessage made the learner's record, and an account deleted mid-reply must stay deleted.
    Usage.updateOne({ user: userId, day }, { $inc: inc }),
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
