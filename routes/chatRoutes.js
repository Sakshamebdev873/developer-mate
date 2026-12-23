import { Router } from "express";
import { createQuiz, getUsage, sendMessage } from "../controllers/chatController.js";
import { chatLimiter } from "../middleware/chatLimiter.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.post("/", requireAuth, chatLimiter, sendMessage);
router.post("/quiz", requireAuth, chatLimiter, createQuiz);
router.get("/usage", requireAuth, getUsage);

export default router;
