import { Router } from "express";
import {
  deleteAllConversations,
  deleteConversation,
  getConversation,
  listConversations,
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

export default router;
