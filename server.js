import { env } from "./config/env.js";
import express from "express";
import mongoose from "mongoose";
import morgan from "morgan";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import authRoutes from "./routes/authRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan(env.isProduction ? "combined" : "dev"));
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/api/v1/health", (_req, res) => res.json({ ok: true, model: env.gemini.model }));
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/conversations", conversationRoutes);
app.use("/api/v1/chat", chatRoutes);
app.use("/api", notFoundHandler);

// In production, serve the built React app from the same origin.
const clientDist = path.join(path.dirname(fileURLToPath(import.meta.url)), "client", "dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use(errorHandler);

const start = async () => {
  try {
    await mongoose.connect(env.mongoUrl);
    app.listen(env.port, () => console.log(`Dev Mate API on http://localhost:${env.port} (Gemini model: ${env.gemini.model})`));
  } catch (err) {
    console.error("Couldn't connect to MongoDB. Check MONGO_URL in .env.\n", err.message);
    process.exit(1);
  }
};

start();
