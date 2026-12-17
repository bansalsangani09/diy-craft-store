import * as authService from "../services/auth.service.js";
import * as notificationService from "../services/notification.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parseCookies } from "../utils/auth.js";

function getCookieOptions(maxAgeMs, path = "/") {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path,
    maxAge: maxAgeMs,
  };
}

function setAuthCookies(res, { accessToken, refreshToken }) {
  res.cookie("accessToken", accessToken, getCookieOptions(15 * 60 * 1000, "/"));
  res.cookie("refreshToken", refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000, "/"));
}

function clearAuthCookies(res) {
  const isProd = process.env.NODE_ENV === "production";
  const base = { httpOnly: true, secure: isProd, sameSite: isProd ? "none" : "lax", path: "/" };
  res.clearCookie("accessToken", base);
  res.clearCookie("refreshToken", base);
  res.clearCookie("refreshToken", { ...base, path: "/api/auth" });
}

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  setAuthCookies(res, result);
  res.status(201).json({
    success: true,
    message: "Account created.",
    data: {
      user: result.user,
      token: result.accessToken,
      accessToken: result.accessToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser({ ...req.body, req });
  setAuthCookies(res, result);
  res.json({
    success: true,
    data: {
      user: result.user,
      token: result.accessToken,
      accessToken: result.accessToken,
    },
  });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginUser({ ...req.body, requireAdmin: true, req });
  setAuthCookies(res, result);
  res.json({
    success: true,
    data: {
      user: result.user,
      token: result.accessToken,
      accessToken: result.accessToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const rawRefreshToken = cookies.refreshToken || req.body?.refreshToken;
  try {
    const result = await authService.refreshUserSession(rawRefreshToken);
    setAuthCookies(res, result);
    res.json({
      success: true,
      data: {
        user: result.user,
        token: result.accessToken,
        accessToken: result.accessToken,
      },
    });
  } catch (error) {
    clearAuthCookies(res);
    throw error;
  }
});

export const logout = asyncHandler(async (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const rawRefreshToken = cookies.refreshToken || req.body?.refreshToken;
  await authService.logoutUser(rawRefreshToken);
  clearAuthCookies(res);
  res.json({ success: true, message: "Logged out successfully" });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: authService.sanitizeUser(req.user, Array.from(req.permissions || [])),
    },
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateOwnProfile(req.user._id, req.body);
  res.json({ success: true, data: { user } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const result = await authService.changeOwnPassword(req.user._id, req.body);
  clearAuthCookies(res);
  res.json({ success: true, message: "Password changed. Please sign in again.", data: result });
});

export const requestDeletion = asyncHandler(async (req, res) => {
  const data = await authService.requestAccountDeletion(req.user._id);
  res.json({
    success: true,
    message: "Account deletion requested. Your account will be anonymized in 14 days unless cancelled.",
    data,
  });
});

export const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await notificationService.listUserNotifications(req.user._id);
  res.json({ success: true, data: notifications });
});

export const readNotification = asyncHandler(async (req, res) => {
  const item = await notificationService.markNotificationRead(req.user._id, req.params.id);
  res.json({ success: true, data: item });
});

export const readAllNotifications = asyncHandler(async (req, res) => {
  const notifications = await notificationService.markAllNotificationsRead(req.user._id);
  res.json({ success: true, data: notifications });
});

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await authService.listAllUsers();
  res.json({ success: true, data: users });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await authService.updateUserRole(
    req.params.id,
    req.body.role,
    req.user._id,
    req,
    req.body.roleId || null
  );
  res.json({ success: true, data: { user } });
});

export const createAdmin = asyncHandler(async (req, res) => {
  const user = await authService.createAdminMember(req.body, req.user, req);
  res.status(201).json({ success: true, data: { user } });
});

export const deactivateAdmin = asyncHandler(async (req, res) => {
  const user = await authService.deactivateAdminMember(req.params.id, req.user, req);
  res.json({ success: true, data: { user } });
});

export const listRoles = asyncHandler(async (_req, res) => {
  const roles = await authService.listRoles();
  res.json({ success: true, data: roles });
});

export const createRole = asyncHandler(async (req, res) => {
  const role = await authService.createRole(req.body, req.user, req);
  res.status(201).json({ success: true, data: role });
});

export const updateRole = asyncHandler(async (req, res) => {
  const role = await authService.updateRole(req.params.id, req.body, req.user, req);
  res.json({ success: true, data: role });
});

export const deleteRole = asyncHandler(async (req, res) => {
  await authService.deleteRole(req.params.id, req.user, req);
  res.json({ success: true, message: "Role deleted" });
});

export const listPermissions = asyncHandler(async (_req, res) => {
  const perms = await authService.listPermissions();
  res.json({ success: true, data: perms });
});

export const listAuditLogs = asyncHandler(async (req, res) => {
  const result = await authService.listAuditLogs(req.query);
  res.json({ success: true, data: result.logs, pagination: result.pagination });
});
