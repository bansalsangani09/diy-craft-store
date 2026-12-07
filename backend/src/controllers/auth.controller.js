import * as authService from "../services/auth.service.js";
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
  res.cookie("refreshToken", refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000, "/api/auth"));
}

function clearAuthCookies(res) {
  const isProd = process.env.NODE_ENV === "production";
  const base = { httpOnly: true, secure: isProd, sameSite: isProd ? "none" : "lax" };
  res.clearCookie("accessToken", { ...base, path: "/" });
  res.clearCookie("refreshToken", { ...base, path: "/api/auth" });
}

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  setAuthCookies(res, result);
  res.status(201).json({
    success: true,
    message: "Account created. Please verify your email address.",
    data: {
      user: result.user,
      token: result.accessToken,
      ...(result.verificationPreviewToken
        ? {
            verificationPreviewToken: result.verificationPreviewToken,
            verificationUrl: result.verificationUrl,
          }
        : {}),
    },
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const token = req.body?.token || req.query?.token;
  const result = await authService.verifyEmailToken(token);
  res.json({
    success: true,
    message: "Email verified successfully.",
    data: result,
  });
});

export const resendVerification = asyncHandler(async (req, res) => {
  const result = await authService.resendVerificationEmail(req.user._id);
  res.json({
    success: true,
    message: "Verification email sent.",
    data: result,
  });
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  setAuthCookies(res, result);
  res.json({
    success: true,
    data: {
      user: result.user,
      token: result.accessToken,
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

export const forgotPassword = asyncHandler(async (req, res) => {
  const preview = await authService.requestPasswordReset(req.body.email);
  res.json({
    success: true,
    message: "If an account exists for that email, a password reset link has been sent.",
    data: preview,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetPassword(req.body);
  clearAuthCookies(res);
  res.json({
    success: true,
    message: "Password updated successfully. Please sign in with your new password.",
    data: result,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: authService.sanitizeUser(req.user) } });
});

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await authService.listAllUsers();
  res.json({ success: true, data: users });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await authService.updateUserRole(req.params.id, req.body.role, req.user._id);
  res.json({ success: true, data: { user } });
});
