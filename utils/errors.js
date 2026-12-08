import { StatusCodes } from "http-status-codes";

export class AppError extends Error {
  constructor(message, statusCode = StatusCodes.INTERNAL_SERVER_ERROR) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

export const badRequest = (msg) => new AppError(msg, StatusCodes.BAD_REQUEST);
export const unauthenticated = (msg = "Log in to continue.") => new AppError(msg, StatusCodes.UNAUTHORIZED);
export const forbidden = (msg = "You can't do that.") => new AppError(msg, StatusCodes.FORBIDDEN);
export const notFound = (msg = "Not found.") => new AppError(msg, StatusCodes.NOT_FOUND);
export const conflict = (msg) => new AppError(msg, StatusCodes.CONFLICT);
