import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  changePassword,
  confirmAge,
  deleteAccount,
  exportData,
  login,
  logout,
  logoutEverywhere,
  me,
  register,
  updateMe,
} from "../controllers/authController.js";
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
router.post("/logout-all", requireAuth, logoutEverywhere);
router.get("/me", optionalAuth, me);
router.patch("/me", requireAuth, updateMe);
router.post("/password", authLimiter, requireAuth, changePassword);
router.post("/confirm-age", requireAuth, confirmAge);
router.get("/export", requireAuth, exportData);
router.delete("/me", authLimiter, requireAuth, deleteAccount);

export default router;
