import { AUTH_COOKIE, verifyToken } from "../utils/auth.js";
import { unauthenticated } from "../utils/errors.js";

export const requireAuth = async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token) return next(unauthenticated());
  try {
    const { sub } = await verifyToken(token);
    req.userId = sub;
    next();
  } catch {
    next(unauthenticated("Your session expired. Log in again."));
  }
};

/** Sets req.userId when a valid session cookie is present; never rejects. */
export const optionalAuth = async (req, _res, next) => {
  const token = req.cookies?.[AUTH_COOKIE];
  if (token) {
    try {
      req.userId = (await verifyToken(token)).sub;
    } catch {
      /* treat as logged out */
    }
  }
  next();
};
