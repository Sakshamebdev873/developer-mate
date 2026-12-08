import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";

export const notFoundHandler = (req, res) =>
  res.status(StatusCodes.NOT_FOUND).json({ msg: `No route for ${req.method} ${req.originalUrl}.` });

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  let status = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  let msg = err.statusCode ? err.message : "Something went wrong on the server. Try again.";

  if (err instanceof mongoose.Error.CastError) {
    status = StatusCodes.NOT_FOUND;
    msg = "That conversation doesn't exist.";
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = StatusCodes.BAD_REQUEST;
    msg = Object.values(err.errors)[0]?.message || "Invalid data.";
  } else if (err.type === "entity.too.large") {
    status = StatusCodes.REQUEST_TOO_LONG;
    msg = "That message is too long.";
  }

  if (status >= 500) console.error(err);
  if (res.headersSent) return res.end();
  res.status(status).json({ msg });
};
