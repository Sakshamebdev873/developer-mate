import { AUTH_COOKIE, verifyToken } from "../utils/auth.js";
import { unauthenticated } from "../utils/errors.js";

export const requireAuth = (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return next(unauthenticated());
  try {
    const { sub } = verifyToken(token);
    req.userId = sub;
    next();
  } catch {
    next(unauthenticated("Your session expired. Log in again."));
  }
};
