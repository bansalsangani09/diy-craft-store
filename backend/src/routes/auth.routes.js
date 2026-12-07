import { Router } from "express";
import {
  forgotPassword,
  getMe,
  listUsers,
  login,
  logout,
  refresh,
  register,
  resendVerification,
  resetPassword,
  updateUserRole,
  verifyEmail,
} from "../controllers/auth.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { createRateLimiter } from "../middleware/rateLimit.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  validateForgotPassword,
  validateLogin,
  validateRegister,
  validateResetPassword,
  validateUpdateRole,
  validateVerifyEmail,
} from "../validators/auth.validator.js";

const router = Router();

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.LOGIN_RATE_LIMIT_MAX || 10),
  keyGenerator: (req) => `${req.ip}:${String(req.body?.email || "").toLowerCase().trim()}`,
  message: "Too many login attempts. Please wait before trying again.",
});

const authActionLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
});

router.post("/register", authActionLimiter, validateBody(validateRegister), register);
router.post("/login", loginLimiter, validateBody(validateLogin), login);
router.post("/refresh", refresh);
router.post("/logout", logout);

router.get("/verify-email", verifyEmail);
router.post("/verify-email", validateBody(validateVerifyEmail), verifyEmail);
router.post("/resend-verification", authenticate, authActionLimiter, resendVerification);

router.post("/forgot-password", authActionLimiter, validateBody(validateForgotPassword), forgotPassword);
router.post("/reset-password", authActionLimiter, validateBody(validateResetPassword), resetPassword);

router.get("/me", authenticate, getMe);

router.get("/users", authenticate, authorizeRoles("admin", "super_admin"), listUsers);
router.patch(
  "/users/:id/role",
  authenticate,
  authorizeRoles("super_admin"),
  validateBody(validateUpdateRole),
  updateUserRole
);

export default router;
