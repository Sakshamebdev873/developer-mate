import { env } from "./config/env.js";
import mongoose from "mongoose";
import { createApp } from "./app.js";

const app = createApp();

const start = async () => {
  try {
    await mongoose.connect(env.mongoUrl);
  } catch (err) {
    console.error("Couldn't connect to MongoDB. Check MONGO_URL in .env.\n", err.message);
    process.exit(1);
  }

  // Express 5 also calls this when listening fails, for example because the port is taken.
  const server = app.listen(env.port, (err) => {
    if (err) {
      console.error(`Couldn't listen on port ${env.port}: ${err.message}`);
      process.exit(1);
    }
    console.log(`Dev Mate API on http://localhost:${env.port} (Gemini model: ${env.gemini.model})`);
  });

  // On deploy the platform sends SIGTERM. Stop taking new connections, let replies that are
  // streaming finish (up to 25s), then close the database and exit.
  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received: finishing open requests, then shutting down.`);
    server.close(async () => {
      await mongoose.disconnect().catch(() => {});
      process.exit(0);
    });
    server.closeIdleConnections?.();
    setTimeout(() => {
      console.error("Open requests didn't finish in time; exiting.");
      process.exit(1);
    }, 25_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

start();
