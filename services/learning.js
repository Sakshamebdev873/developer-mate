import Conversation from "../models/Conversation.js";
import Exercise from "../models/Exercise.js";

const MAX_CONCEPT_LENGTH = 40;
// A concept counts as "coming back" once it has shown up in this many chats.
export const RECURRING_CHATS = 2;

/** Tidies a concept name from Gemini or the client: one short line, no quotes or trailing punctuation. */
export const cleanConcept = (name) =>
  String(name ?? "")
    .replace(/[\s`"<>]+/g, " ")
    .trim()
    .replace(/[.,;:]+$/, "")
    .slice(0, MAX_CONCEPT_LENGTH)
    .trim();

export const conceptKey = (name) => cleanConcept(name).toLowerCase();

/** Solved without looking at the solution first. */
export const solvedAlone = (e) => Boolean(e.solvedAt && (!e.revealedAt || e.revealedAt > e.solvedAt));

/**
 * What a learner has worked on, per concept, from chat recaps, quiz answers and exercises.
 * It's worked out from the chats each time rather than stored, so deleting a chat also
 * removes what it said about the learner.
 */
export function summariseConcepts(conversations, exercises = []) {
  const concepts = new Map();
  const entry = (name, at) => {
    const key = conceptKey(name);
    if (!key) return null;
    if (!concepts.has(key)) {
      concepts.set(key, { name: cleanConcept(name), chats: [], quizRight: 0, quizWrong: 0, solved: 0, lastSeen: at });
    }
    const c = concepts.get(key);
    if (at > c.lastSeen) c.lastSeen = at;
    return c;
  };
  const addChat = (c, conversation) => {
    if (!c.chats.some((x) => String(x.id) === String(conversation._id))) {
      c.chats.push({ id: conversation._id, title: conversation.title });
    }
  };

  for (const conversation of conversations) {
    for (const name of conversation.recap?.concepts ?? []) {
      const c = entry(name, conversation.recap.createdAt ?? conversation.updatedAt);
      if (c) addChat(c, conversation);
    }
    for (const { quiz } of conversation.messages ?? []) {
      if (!quiz?.concept || quiz.picked == null) continue;
      const c = entry(quiz.concept, conversation.updatedAt);
      if (!c) continue;
      addChat(c, conversation);
      if (quiz.picked === quiz.answer) c.quizRight++;
      else c.quizWrong++;
    }
  }
  for (const e of exercises) {
    const c = entry(e.concept, e.solvedAt ?? e.createdAt);
    if (c && solvedAlone(e)) c.solved++;
  }

  return [...concepts.values()]
    .map((c) => ({ ...c, recurring: c.chats.length >= RECURRING_CHATS }))
    .sort((a, b) => b.chats.length - a.chats.length || b.lastSeen - a.lastSeen);
}

/** The learner's chats that say something about a concept, newest first, without the message text. */
export const learningChats = (userId) =>
  Conversation.find({
    user: userId,
    deletedAt: null,
    $or: [{ "recap.concepts.0": { $exists: true } }, { "messages.quiz.concept": { $exists: true } }],
  })
    .sort({ updatedAt: -1 })
    .limit(300)
    .select("title updatedAt recap messages.quiz.concept messages.quiz.picked messages.quiz.answer")
    .lean();

export const listExercises = (userId) =>
  Exercise.find({ user: userId, verified: true })
    .sort({ createdAt: -1 })
    .limit(200)
    .select("concept language title attempts revealedAt solvedAt createdAt")
    .lean();

/** Concept names already in use, so Gemini reuses "list indexing" instead of inventing "indexing lists". Never throws. */
export async function knownConcepts(userId) {
  try {
    return summariseConcepts(await learningChats(userId)).slice(0, 40).map((c) => c.name);
  } catch (err) {
    console.error("Couldn't load known concepts:", err.message);
    return [];
  }
}

/** Concepts that keep coming back in the learner's other chats, for the tutor's prompt. Never throws. */
export async function recurringConcepts(userId, currentChatId) {
  try {
    const chats = (await learningChats(userId)).filter((c) => String(c._id) !== String(currentChatId));
    return summariseConcepts(chats).filter((c) => c.recurring).slice(0, 5).map((c) => c.name);
  } catch (err) {
    console.error("Couldn't load recurring concepts:", err.message);
    return [];
  }
}
