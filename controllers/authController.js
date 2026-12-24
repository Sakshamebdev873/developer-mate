import { StatusCodes } from "http-status-codes";
import User, { GOALS, LEVELS } from "../models/User.js";
import Conversation, { HELP_LEVELS } from "../models/Conversation.js";
import Exercise from "../models/Exercise.js";
import Usage from "../models/Usage.js";
import {
  AUTH_COOKIE,
  clearAuthCookie,
  hashPassword,
  needsRehash,
  setAuthCookie,
  verifyPassword,
} from "../utils/auth.js";
import { badRequest, conflict, unauthenticated } from "../utils/errors.js";
import { migrateLegacySessions } from "../services/legacyMigration.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const UNDER_18_MSG = "Dev Mate is for people 18 and over. Confirm your age to continue.";
const MIN_PASSWORD = 8;
// bcrypt ignores everything after 72 bytes, so a longer password would be weaker than it looks.
const MAX_PASSWORD_BYTES = 72;
const EMAIL_TAKEN_MSG = "An account with this email already exists. Log in instead.";

const checkNewPassword = (password) => {
  if (password.length < MIN_PASSWORD) throw badRequest(`Use a password with at least ${MIN_PASSWORD} characters.`);
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    throw badRequest(`Use a password with at most ${MAX_PASSWORD_BYTES} characters (fewer with accents or emoji).`);
  }
};

export const register = async (req, res) => {
  const name = String(req.body?.name ?? "").trim().slice(0, 60);
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  if (!name) throw badRequest("Enter your name.");
  if (!EMAIL_RE.test(email)) throw badRequest("Enter a valid email address.");
  checkNewPassword(password);
  if (req.body?.adult !== true) throw badRequest(UNDER_18_MSG);

  if (await User.exists({ email })) throw conflict(EMAIL_TAKEN_MSG);

  const user = await User.create({ name, email, password: await hashPassword(password), ageConfirmedAt: new Date() }).catch((err) => {
    // Two sign-ups at once (a double click): both passed the check above, the unique index stopped this one.
    if (err?.code === 11000) throw conflict(EMAIL_TAKEN_MSG);
    throw err;
  });
  await setAuthCookie(res, user);
  res.status(StatusCodes.CREATED).json({ user: user.toPublic() });
};

export const login = async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  if (!email || !password) throw badRequest("Enter your email and password.");

  const user = await User.findOne({ email }).select("+password");
  // Same message for both cases so the form doesn't reveal which emails have accounts.
  if (!user || !(await verifyPassword(password, user.password))) {
    throw unauthenticated("That email and password don't match an account.");
  }

  // Upgrade hashes made with an older, cheaper bcrypt cost while we have the plain password.
  if (needsRehash(user.password)) {
    user.password = await hashPassword(password);
    await user.save();
  }

  await migrateLegacySessions(user._id).catch((err) => console.error("Legacy chat migration failed:", err));
  await setAuthCookie(res, user);
  res.json({ user: user.toPublic() });
};

export const logout = (_req, res) => {
  clearAuthCookie(res);
  res.json({ msg: "Logged out." });
};

/** POST /auth/logout-all: ends every session on every device, including this one. */
export const logoutEverywhere = async (req, res) => {
  await User.updateOne({ _id: req.userId }, { $inc: { tokenVersion: 1 } });
  clearAuthCookie(res);
  res.json({ msg: "Logged out on every device." });
};

/** The logged-in person, or `{ user: null }` for visitors. */
export const me = async (req, res) => {
  const user = req.userId ? await User.findById(req.userId) : null;
  if (!user && req.cookies?.[AUTH_COOKIE]) clearAuthCookie(res);
  res.json({ user: user ? user.toPublic() : null });
};

const cleanProfile = (input) => {
  const profile = {};
  if (input.level !== undefined) {
    if (input.level !== null && !LEVELS.includes(input.level)) throw badRequest("Pick a level from the list.");
    profile.level = input.level ?? undefined;
  }
  if (input.goal !== undefined) {
    if (input.goal !== null && !GOALS.includes(input.goal)) throw badRequest("Pick a goal from the list.");
    profile.goal = input.goal ?? undefined;
  }
  if (input.languages !== undefined) {
    if (!Array.isArray(input.languages)) throw badRequest("Languages must be a list.");
    profile.languages = [...new Set(input.languages.map((l) => String(l).trim().slice(0, 30)).filter(Boolean))].slice(0, 8);
  }
  if (input.replyLanguage !== undefined) profile.replyLanguage = String(input.replyLanguage ?? "").trim().slice(0, 40);
  if (input.defaultHelp !== undefined) {
    if (!HELP_LEVELS.includes(input.defaultHelp)) throw badRequest("Unknown help level.");
    profile.defaultHelp = input.defaultHelp;
  }
  return profile;
};

/** PATCH /auth/me  { name?, profile?, onboarded? }: settings and the first-run questions. */
export const updateMe = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw unauthenticated();
  const { name, profile, onboarded } = req.body ?? {};

  if (name !== undefined) {
    const n = String(name).trim();
    if (!n) throw badRequest("Enter your name.");
    user.name = n.slice(0, 60);
  }
  if (profile !== undefined) {
    if (typeof profile !== "object" || profile === null) throw badRequest("Invalid profile.");
    const current = user.profile?.toObject?.() ?? {};
    user.profile = { ...current, ...cleanProfile(profile) };
  }
  if (onboarded && !user.onboardedAt) user.onboardedAt = new Date();

  await user.save();
  res.json({ user: user.toPublic() });
};

/** POST /auth/password  { current, next }: signs out other devices, keeps this one. */
export const changePassword = async (req, res) => {
  const current = String(req.body?.current ?? "");
  const next = String(req.body?.next ?? "");
  checkNewPassword(next);

  const user = await User.findById(req.userId).select("+password");
  if (!user) throw unauthenticated();
  if (!(await verifyPassword(current, user.password))) throw badRequest("Your current password isn't right.");

  user.password = await hashPassword(next);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  await setAuthCookie(res, user);
  res.json({ msg: "Password changed. Other devices have been logged out." });
};

/** POST /auth/confirm-age: for accounts made before the age gate. */
export const confirmAge = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw unauthenticated();
  if (!user.ageConfirmedAt) {
    user.ageConfirmedAt = new Date();
    await user.save();
  }
  res.json({ user: user.toPublic() });
};

/** GET /auth/export: everything Dev Mate stores about the learner, as JSON. */
export const exportData = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw unauthenticated();
  const conversations = await Conversation.find({ user: req.userId, deletedAt: null })
    .select("-replyingSince -__v")
    .sort({ createdAt: 1 })
    .lean();
  const exercises = await Exercise.find({ user: req.userId, verified: true }).select("-user -__v").sort({ createdAt: 1 }).lean();
  const usage = await Usage.find({ user: req.userId }).select("-_id -user -__v").sort({ day: 1 }).lean();
  res.set("Content-Disposition", `attachment; filename="dev-mate-export-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json({
    exportedAt: new Date().toISOString(),
    account: { ...user.toPublic(), createdAt: user.createdAt, ageConfirmedAt: user.ageConfirmedAt },
    conversations,
    exercises,
    usage,
  });
};

/** DELETE /auth/me  { password }: deletes the account and every chat. */
export const deleteAccount = async (req, res) => {
  const user = await User.findById(req.userId).select("+password");
  if (!user) throw unauthenticated();
  if (!(await verifyPassword(String(req.body?.password ?? ""), user.password))) {
    throw badRequest("Enter your password to delete your account.");
  }
  await Conversation.deleteMany({ user: req.userId });
  await Exercise.deleteMany({ user: req.userId });
  await Usage.deleteMany({ user: req.userId });
  await User.deleteOne({ _id: req.userId });
  clearAuthCookie(res);
  res.json({ msg: "Account deleted." });
};
