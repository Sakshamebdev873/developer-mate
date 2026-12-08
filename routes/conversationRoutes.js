import { Router } from "express";
import {
  answerQuiz,
  deleteAllConversations,
  deleteConversation,
  getConversation,
  listConversations,
  restoreConversation,
  setFeedback,
  updateConversation,
} from "../controllers/conversationController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.get("/", listConversations);
router.delete("/", deleteAllConversations);
router.get("/:id", getConversation);
router.patch("/:id", updateConversation);
router.delete("/:id", deleteConversation);
router.post("/:id/restore", restoreConversation);
router.patch("/:id/messages/:messageId/feedback", setFeedback);
router.patch("/:id/messages/:messageId/quiz", answerQuiz);

export default router;
