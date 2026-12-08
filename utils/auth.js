import bcrypt from "bcrypt";
import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.js";

export const AUTH_COOKIE = "devmate_token";
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

// Cost 12 is the current OWASP-style floor for bcrypt. Older hashes (cost 10) are upgraded on login.
export const BCRYPT_COST = process.env.NODE_ENV === "test" ? 4 : 12;
export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_COST);
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);
export const needsRehash = (hash) => bcrypt.getRounds(hash) < BCRYPT_COST;

const secret = new TextEncoder().encode(env.jwtSecret);

/** `tv` is the user's tokenVersion: bumping it on the user invalidates every token signed before. */
export const signToken = (userId, tokenVersion = 0) =>
  new SignJWT({ tv: tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);

/** Resolves to the token's payload; rejects when the token is invalid or expired. */
export const verifyToken = async (token) => (await jwtVerify(token, secret, { algorithms: ["HS256"] })).payload;

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.isProduction,
  path: "/",
};

export const setAuthCookie = async (res, user) =>
  res.cookie(AUTH_COOKIE, await signToken(user._id, user.tokenVersion ?? 0), { ...cookieOptions, maxAge: SEVEN_DAYS });

export const clearAuthCookie = (res) => res.clearCookie(AUTH_COOKIE, cookieOptions);
