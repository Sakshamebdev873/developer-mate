import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Exercise, { EXERCISE_LANGUAGES } from "../models/Exercise.js";
import { AppError, badRequest, forbidden, notFound } from "../utils/errors.js";
import { UNDER_18_MSG } from "./authController.js";
import { findOwnConversation, serializeRecap } from "./conversationController.js";
import { describeGeminiError, generateExercise, generateRecap } from "../services/gemini.js";
import { cleanConcept, knownConcepts, learningChats, listExercises, solvedAlone, summariseConcepts } from "../services/learning.js";
import { recordTokens, returnMessage, takeMessage } from "../services/usage.js";

// Exercises nobody verified (the tab was closed while checking) are cleared after this long.
const UNVERIFIED_TTL_MS = 60 * 60 * 1000;
const MAX_CODE_LENGTH = 10_000;

const geminiFailure = async (userId, err, label, fallback) => {
  console.error(`${label} failed:`, err.status ?? "", err.message);
  if (userId && !err.blocked) await returnMessage(userId);
  return new AppError(err.status || err.blocked ? describeGeminiError(err) : fallback, 502);
};

/**
 * POST /learning/recap  { conversationId }: "What did I learn?". Writes a short recap of a chat and
 * tags it with concepts. Asking again returns the saved recap until the chat has a newer reply.
 */
export const createRecap = async (req, res) => {
  const { conversationId } = req.body ?? {};
  if (!conversationId) throw badRequest("Pick a chat to recap.");
  if (!req.user.ageConfirmedAt) throw forbidden(UNDER_18_MSG);

  const conversation = await findOwnConversation(req.userId, conversationId);
  const lastReply = conversation.messages.findLast((m) => m.role === "model" && m.content.trim());
  if (!lastReply) throw badRequest("There's nothing to recap yet. Ask Dev Mate something first.");
  if (conversation.recap?.messageId?.equals(lastReply._id)) return res.json({ recap: serializeRecap(conversation.recap) });

  const remaining = await takeMessage(req.userId);
  let result;
  try {
    result = await generateRecap({
      messages: conversation.messages,
      profile: req.user.profile,
      known: await knownConcepts(req.userId),
    });
  } catch (err) {
    throw await geminiFailure(req.userId, err, "Recap", "Dev Mate couldn't write a recap this time. Try again.");
  }
  const { usage, ...fields } = result;
  recordTokens(req.userId, usage);

  // Set only the recap, so this can't overwrite a reply that streamed in meanwhile.
  const recap = { ...fields, messageId: lastReply._id, createdAt: new Date() };
  await Conversation.updateOne({ _id: conversation._id }, { $set: { recap } }, { timestamps: false });
  res.json({ recap: serializeRecap(recap), remaining });
};

/** GET /learning: concepts worked on, saved recaps and exercises. */
export const getLearning = async (req, res) => {
  const [chats, exercises] = await Promise.all([learningChats(req.userId), listExercises(req.userId)]);
  res.json({
    concepts: summariseConcepts(chats, exercises),
    recaps: chats
      .filter((c) => c.recap?.learned)
      .map((c) => ({ conversationId: c._id, title: c.title, ...serializeRecap(c.recap) }))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 50),
    exercises: exercises.map(({ _id, concept, language, title, attempts, createdAt, ...e }) => ({
      id: _id,
      concept,
      language,
      title,
      attempts,
      createdAt,
      solved: Boolean(e.solvedAt),
      solvedAlone: solvedAlone(e),
    })),
  });
};

const findOwnExercise = async (userId, id) => {
  const exercise = mongoose.isValidObjectId(id) ? await Exercise.findOne({ _id: id, user: userId }) : null;
  if (!exercise) throw notFound("That exercise doesn't exist or was deleted.");
  return exercise;
};

const defaultLanguage = (profile) =>
  (profile?.languages ?? []).map((l) => l.toLowerCase()).find((l) => EXERCISE_LANGUAGES.includes(l)) ?? "python";

/**
 * POST /learning/exercises  { concept, language?, replaces? }
 *
 * Writes an exercise. It starts unverified: the browser runs the solution against the checks and
 * then confirms with PATCH { verified: true }. If the solution fails, the client asks again with
 * `replaces`, which swaps the broken exercise for a new one without using up another message, once.
 */
export const createExercise = async (req, res) => {
  const { replaces } = req.body ?? {};
  let concept = cleanConcept(req.body?.concept);
  let language = req.body?.language ?? defaultLanguage(req.user.profile);
  if (!req.user.ageConfirmedAt) throw forbidden(UNDER_18_MSG);
  if (!replaces && !concept) throw badRequest("Pick a concept to practise.");
  if (!EXERCISE_LANGUAGES.includes(language)) throw badRequest("Exercises are available in Python and JavaScript.");

  let remaining;
  if (replaces) {
    const broken = mongoose.isValidObjectId(replaces)
      ? await Exercise.findOneAndDelete({ _id: replaces, user: req.userId, verified: false, replacement: { $ne: true } })
      : null;
    if (!broken) throw badRequest("That exercise can't be replaced. Ask for a new one.");
    ({ concept, language } = broken);
  } else {
    remaining = await takeMessage(req.userId);
  }

  const earlier = await Exercise.find({ user: req.userId, concept }).sort({ createdAt: -1 }).limit(8).select("title").lean();
  let result;
  try {
    result = await generateExercise({ concept, language, profile: req.user.profile, avoid: earlier.map((e) => e.title) });
  } catch (err) {
    // A replacement was free, so there is nothing to give back.
    throw await geminiFailure(replaces ? null : req.userId, err, "Exercise", "Dev Mate couldn't write an exercise this time. Try again.");
  }
  recordTokens(req.userId, result.usage);
  if (!result.exercise) {
    throw new AppError(
      `"${concept}" doesn't fit a short ${language === "python" ? "Python" : "JavaScript"} exercise. Try the other language, or ask for one in a chat.`,
      422
    );
  }

  await Exercise.deleteMany({ user: req.userId, verified: false, createdAt: { $lt: new Date(Date.now() - UNVERIFIED_TTL_MS) } });
  const exercise = await Exercise.create({
    ...result.exercise,
    user: req.userId,
    concept,
    language,
    replacement: replaces ? true : undefined,
  });
  res.status(201).json({ exercise: serializeExercise(exercise), remaining });
};

export const getExercise = async (req, res) => {
  res.json({ exercise: serializeExercise(await findOwnExercise(req.userId, req.params.id)) });
};

/** PATCH /learning/exercises/:id  { verified?: true, code?, passed?: bool, revealed?: true } */
export const updateExercise = async (req, res) => {
  const { verified, code, passed, revealed } = req.body ?? {};
  if (code !== undefined && (typeof code !== "string" || code.length > MAX_CODE_LENGTH)) {
    throw badRequest(`Code can be up to ${MAX_CODE_LENGTH.toLocaleString()} characters.`);
  }
  if (passed !== undefined && typeof passed !== "boolean") throw badRequest("Unknown result.");

  const exercise = await findOwnExercise(req.userId, req.params.id);
  if (verified === true) exercise.verified = true;
  if (code !== undefined) exercise.code = code;
  if (passed !== undefined) {
    exercise.attempts += 1;
    if (passed) exercise.solvedAt ??= new Date();
  }
  if (revealed === true) exercise.revealedAt ??= new Date();
  await exercise.save();
  res.json({ exercise: serializeExercise(exercise) });
};

export const deleteExercise = async (req, res) => {
  const exercise = await findOwnExercise(req.userId, req.params.id);
  await exercise.deleteOne();
  res.json({ msg: "Exercise deleted." });
};

const serializeExercise = (e) => ({
  id: e._id,
  concept: e.concept,
  language: e.language,
  title: e.title,
  task: e.task,
  starter: e.starter,
  checks: e.checks.map(({ call, expected }) => ({ call, expected })),
  hints: e.hints,
  code: e.code ?? null,
  attempts: e.attempts,
  verified: e.verified,
  revealed: Boolean(e.revealedAt),
  solved: Boolean(e.solvedAt),
  // Sent while the browser still has to verify it, then only once the learner has solved it or asked.
  ...((!e.verified || e.revealedAt || e.solvedAt) && { solution: e.solution }),
  createdAt: e.createdAt,
});
