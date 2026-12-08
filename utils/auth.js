import bcrypt from "bcrypt";
import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env.js";

export const AUTH_COOKIE = "devmate_token";
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

export const hashPassword = (password) => bcrypt.hash(password, 10);
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);

const secret = new TextEncoder().encode(env.jwtSecret);

export const signToken = (userId) =>
  new SignJWT().setProtectedHeader({ alg: "HS256" }).setSubject(String(userId)).setIssuedAt().setExpirationTime("7d").sign(secret);

/** Resolves to the token's payload; rejects when the token is invalid or expired. */
export const verifyToken = async (token) => (await jwtVerify(token, secret, { algorithms: ["HS256"] })).payload;

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.isProduction,
  path: "/",
};

export const setAuthCookie = async (res, userId) =>
  res.cookie(AUTH_COOKIE, await signToken(userId), { ...cookieOptions, maxAge: SEVEN_DAYS });

export const clearAuthCookie = (res) => res.clearCookie(AUTH_COOKIE, cookieOptions);
