import { parseCookies } from "../utils/auth.js";
import { Router } from "express";
import {
  adminLogin,
  changePassword,
  getMe,
  getMyNotifications,
  listAuditLogs,
  login,
  logout,
  readAllNotifications,
  readNotification,
  refresh,
  register,
  requestDeletion,
  updateMe,
} from "../controllers/auth.controller.js";
import { authenticate, requirePermission } from "../middleware/auth.middleware.js";
import { createRateLimiter } from "../middleware/rateLimit.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  validateLogin,
  validateRegister,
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
router.post("/admin/login", loginLimiter, validateBody(validateLogin), adminLogin);
router.post("/refresh", refresh);
router.post("/logout", logout);

// An anonymous visit is not a failed login. Keep /me strictly protected.
router.get("/session", (req,res,next)=>{
  res.set("Cache-Control","private, no-store");
  const {accessToken,refreshToken}=parseCookies(req.headers.cookie);
  if (!accessToken && !refreshToken) return res.json({success:true,data:{user:null}});
  next();
}, authenticate, getMe);

router.get("/me", authenticate, getMe);
router.patch("/me", authenticate, updateMe);
router.post("/me/change-password", authenticate, changePassword);
router.post("/me/deletion-request", authenticate, requestDeletion);
router.get("/me/notifications", authenticate, getMyNotifications);
router.patch("/me/notifications/:id/read", authenticate, readNotification);
router.post("/me/notifications/read-all", authenticate, readAllNotifications);

router.get("/audit-logs", authenticate, requirePermission("audit:view"), listAuditLogs);

export default router;
