import { Router } from "express";
import rateLimit from "express-rate-limit";
import { deleteAccount, login, logout, me, register } from "../controllers/authController.js";
import { optionalAuth, requireAuth } from "../middleware/requireAuth.js";

const router = Router();

// Slow down password guessing.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { msg: "Too many attempts. Wait 15 minutes, then try again." },
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.get("/me", optionalAuth, me);
router.delete("/me", requireAuth, deleteAccount);

export default router;
