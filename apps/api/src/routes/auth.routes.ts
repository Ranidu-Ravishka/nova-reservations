import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
	acceptAdministratorInvitation,
	csrfToken,
	currentUser,
	googleLogin,
	linkGoogleAccount,
	login,
	logout,
	register,
	requestPasswordReset,
	resetPassword,
	setupInitialAdmin,
	setupStatus,
} from "../controllers/auth.controller";
import { optionalAuth, requireAuth } from "../middleware/auth.middleware";

const router = Router();
const loginLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	limit: 10,
	standardHeaders: "draft-8",
	legacyHeaders: false,
	message: { message: "Too many sign-in attempts. Try again later." },
});
const recoveryLimiter = rateLimit({
	windowMs: 60 * 60 * 1000,
	limit: 5,
	standardHeaders: "draft-8",
	legacyHeaders: false,
	message: { message: "Too many requests. Try again later." },
});

router.get("/csrf", csrfToken);
router.post("/register", loginLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/logout", optionalAuth, logout);
router.get("/me", requireAuth, currentUser);
router.post("/google", loginLimiter, googleLogin);
router.post("/google/link", requireAuth, linkGoogleAccount);
router.post("/forgot-password", recoveryLimiter, requestPasswordReset);
router.post("/reset-password", recoveryLimiter, resetPassword);
router.get("/admin/setup-status", setupStatus);
router.post("/admin/setup", recoveryLimiter, setupInitialAdmin);
router.post(
	"/admin/invitations/accept",
	recoveryLimiter,
	acceptAdministratorInvitation,
);

export default router;
