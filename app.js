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
import learningRoutes from "./routes/learningRoutes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { HELP_LEVELS, MODES } from "./models/Conversation.js";

// The page code blocks run in (client/public/runner.html). It's loaded in a sandboxed iframe with an
// opaque origin, so it can't read cookies or call the API, and it gets its own, looser policy:
// learner code needs eval, and Python needs Pyodide from jsDelivr plus WebAssembly.
const RUNNER_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net",
  "worker-src blob: data:", // JavaScript runs in a blob: worker, Python in a data: module worker
  "connect-src https://cdn.jsdelivr.net",
  "style-src 'unsafe-inline'",
  "frame-ancestors 'self'",
].join("; ");

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(
    helmet({
      // Defence in depth for model-written Markdown: only our own scripts run, and the app talks only to its own API.
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          // Syntax highlighting sets inline style attributes.
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
          frameSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'self'"],
          upgradeInsecureRequests: env.isProduction ? [] : null,
        },
      },
    })
  );
  if (process.env.NODE_ENV !== "test") app.use(morgan(env.isProduction ? "combined" : "dev"));
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.get("/api/v1/health", (_req, res) => {
    const dbUp = mongoose.connection.readyState === 1;
    res.status(dbUp ? 200 : 503).json({ ok: dbUp, db: dbUp ? "up" : "down", model: env.gemini.model });
  });
  // Limits and options the client needs, so they're defined once, here.
  app.get("/api/v1/config", (_req, res) =>
    res.json({
      maxMessageLength: env.limits.maxMessageLength,
      dailyMessages: env.limits.dailyMessages || null,
      modes: MODES,
      helpLevels: HELP_LEVELS,
    })
  );
  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/conversations", conversationRoutes);
  app.use("/api/v1/chat", chatRoutes);
  app.use("/api/v1/learning", learningRoutes);
  app.use("/api", notFoundHandler);

  // In production, serve the built React app from the same origin.
  const clientDist = path.join(path.dirname(fileURLToPath(import.meta.url)), "client", "dist");
  if (fs.existsSync(clientDist)) {
    app.get("/runner.html", (_req, res) => {
      res.set("Content-Security-Policy", RUNNER_CSP);
      res.sendFile(path.join(clientDist, "runner.html"));
    });
    app.use(express.static(clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
  }

  app.use(errorHandler);
  return app;
}
