import { Router } from "express";
import rateLimit from "express-rate-limit";
import { sendMessage } from "../controllers/chatController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

// Each message costs Gemini quota, so cap it per account.
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  keyGenerator: (req) => req.userId,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { msg: "You're sending messages quickly. Wait a minute, then try again." },
});

router.post("/", requireAuth, chatLimiter, sendMessage);

export default router;
