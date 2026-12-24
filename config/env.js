import { config } from "dotenv";

config();

const required = ["MONGO_URL", "JWT_SECRET", "GEMINI_API_KEY"];
const missing = required.filter((name) => !process.env[name]);
if (missing.length && process.env.NODE_ENV !== "test") {
  console.error(`Missing environment variables: ${missing.join(", ")}. Add them to .env (see .env.example).`);
  process.exit(1);
}

// The example secret is public: anyone could sign their own login with it.
if (process.env.NODE_ENV === "production") {
  if (process.env.JWT_SECRET === "change-me-to-a-long-random-string") {
    console.error("JWT_SECRET is still the example value from .env.example. Set it to a long random string.");
    process.exit(1);
  }
  if (process.env.JWT_SECRET.length < 32) console.warn("JWT_SECRET is short. Use at least 32 random characters.");
}

const int = (name, fallback) => {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

export const env = {
  port: Number(process.env.PORT) || 5100,
  isProduction: process.env.NODE_ENV === "production",
  mongoUrl: process.env.MONGO_URL,
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === "test" ? "test-secret" : undefined),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || "test-key",
    model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
    titleModel: process.env.GEMINI_TITLE_MODEL || "gemini-3.5-flash-lite",
    // Upper bound on one reply (thinking tokens count towards it), so a runaway reply can't run up cost.
    maxOutputTokens: int("GEMINI_MAX_OUTPUT_TOKENS", 8192),
  },
  limits: {
    // Longest message a learner can send, in characters. The client reads it from GET /config.
    maxMessageLength: 12000,
    // Messages (including regenerations and quizzes) per learner per UTC day. 0 = no limit.
    dailyMessages: int("DAILY_MESSAGE_LIMIT", 100),
    // Gemini tokens (input + output) across all learners per UTC day before new chats pause. 0 = no cap.
    globalDailyTokens: int("GLOBAL_DAILY_TOKEN_LIMIT", 0),
  },
};
