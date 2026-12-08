import { StatusCodes } from "http-status-codes";
import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import { AUTH_COOKIE, clearAuthCookie, hashPassword, setAuthCookie, verifyPassword } from "../utils/auth.js";
import { badRequest, conflict, unauthenticated } from "../utils/errors.js";
import { migrateLegacySessions } from "../services/legacyMigration.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const register = async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  if (!name) throw badRequest("Enter your name.");
  if (!EMAIL_RE.test(email)) throw badRequest("Enter a valid email address.");
  if (password.length < 8) throw badRequest("Use a password with at least 8 characters.");

  if (await User.exists({ email })) throw conflict("An account with this email already exists. Log in instead.");

  const user = await User.create({ name, email, password: await hashPassword(password) });
  await setAuthCookie(res, user._id);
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

  await migrateLegacySessions(user._id).catch((err) => console.error("Legacy chat migration failed:", err));
  await setAuthCookie(res, user._id);
  res.json({ user: user.toPublic() });
};

export const logout = (_req, res) => {
  clearAuthCookie(res);
  res.json({ msg: "Logged out." });
};

/** The logged-in person, or `{ user: null }` for visitors. */
export const me = async (req, res) => {
  const user = req.userId ? await User.findById(req.userId) : null;
  if (!user && req.cookies?.[AUTH_COOKIE]) clearAuthCookie(res);
  res.json({ user: user ? user.toPublic() : null });
};

export const deleteAccount = async (req, res) => {
  await Conversation.deleteMany({ user: req.userId });
  await User.deleteOne({ _id: req.userId });
  clearAuthCookie(res);
  res.json({ msg: "Account deleted." });
};
