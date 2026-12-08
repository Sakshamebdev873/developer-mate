import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const AUTH_COOKIE = "devmate_token";
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

export const hashPassword = (password) => bcrypt.hash(password, 10);
export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);

export const signToken = (userId) => jwt.sign({ sub: String(userId) }, env.jwtSecret, { expiresIn: "7d" });
export const verifyToken = (token) => jwt.verify(token, env.jwtSecret);

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.isProduction,
  path: "/",
};

export const setAuthCookie = (res, userId) =>
  res.cookie(AUTH_COOKIE, signToken(userId), { ...cookieOptions, maxAge: SEVEN_DAYS });

export const clearAuthCookie = (res) => res.clearCookie(AUTH_COOKIE, cookieOptions);
