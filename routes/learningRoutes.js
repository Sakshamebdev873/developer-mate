import { Router } from "express";
import {
  createExercise,
  createRecap,
  deleteExercise,
  getExercise,
  getLearning,
  updateExercise,
} from "../controllers/learningController.js";
import { chatLimiter } from "../middleware/chatLimiter.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.get("/", getLearning);
router.post("/recap", chatLimiter, createRecap);
router.post("/exercises", chatLimiter, createExercise);
router.get("/exercises/:id", getExercise);
router.patch("/exercises/:id", updateExercise);
router.delete("/exercises/:id", deleteExercise);

export default router;
