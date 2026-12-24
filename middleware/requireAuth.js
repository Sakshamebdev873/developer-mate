import mongoose from "mongoose";
import User from "../models/User.js";
import { AUTH_COOKIE, verifyToken } from "../utils/auth.js";
import { unauthenticated } from "../utils/errors.js";

/**
 * The signed-in user for a request, or null. A token only counts while its `tv` matches the user's
 * tokenVersion, so logging out everywhere, changing the password or deleting the account ends
 * every session at once. Costs one indexed read per request. A database error is thrown, not
 * treated as "logged out", so a hiccup never ends anyone's session.
 */
async function sessionUser(req) {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return { user: null, reason: "none" };
  let claims;
  try {
    claims = await verifyToken(token);
  } catch {
    return { user: null, reason: "expired" };
  }
  const { sub, tv = 0 } = claims;
  const user = mongoose.isValidObjectId(sub) ? await User.findById(sub).lean() : null;
  if (!user || (user.tokenVersion ?? 0) !== tv) return { user: null, reason: "revoked" };
  return { user };
}

export const requireAuth = async (req, _res, next) => {
  try {
    const { user, reason } = await sessionUser(req);
    if (!user) return next(reason === "none" ? unauthenticated() : unauthenticated("Your session expired. Log in again."));
    req.user = user;
    req.userId = String(user._id);
    next();
  } catch (err) {
    next(err);
  }
};

/** Sets req.user / req.userId when a valid session cookie is present; never rejects. */
export const optionalAuth = async (req, _res, next) => {
  try {
    const { user } = await sessionUser(req);
    if (user) {
      req.user = user;
      req.userId = String(user._id);
    }
    next();
  } catch (err) {
    next(err);
  }
};
