import rateLimit from "express-rate-limit";

// Every request that reaches Gemini costs quota, so cap bursts per account across chats, quizzes,
// recaps and exercises. Use after requireAuth. The daily quota is in services/usage.js.
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  keyGenerator: (req) => req.userId,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { msg: "You're sending messages quickly. Wait a minute, then try again." },
});
