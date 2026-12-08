import { Router } from "express";
import rateLimit from "express-rate-limit";
import { createQuiz, getUsage, sendMessage } from "../controllers/chatController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

// Each message costs Gemini quota, so cap bursts per account. The daily quota is in services/usage.js.
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  keyGenerator: (req) => req.userId,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { msg: "You're sending messages quickly. Wait a minute, then try again." },
});

router.post("/", requireAuth, chatLimiter, sendMessage);
router.post("/quiz", requireAuth, chatLimiter, createQuiz);
router.get("/usage", requireAuth, getUsage);

export default router;
