import mongoose from "mongoose";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import {
  comparePassword,
  generateOpaqueToken,
  hashPassword,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/auth.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "../utils/email.js";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 30 * 60 * 1000;

export function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: Boolean(user.isEmailVerified),
    wishlist: user.wishlist || [],
    createdAt: user.createdAt,
  };
}

function pruneAndAddRefreshToken(user, rawRefreshToken) {
  const now = new Date();
  const activeTokens = (user.refreshTokens || []).filter((entry) => entry.expiresAt > now);
  activeTokens.push({
    tokenHash: hashToken(rawRefreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  // Keep at most 5 active refresh sessions per user
  user.refreshTokens = activeTokens.slice(-5);
}

async function issueSessionForUser(user) {
  const payload = { sub: user._id.toString(), role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  pruneAndAddRefreshToken(user, refreshToken);
  await user.save();
  return { accessToken, refreshToken, user: sanitizeUser(user) };
}

export async function registerUser({ name, email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError("An account with this email already exists", 409);
  }

  const hashedPassword = await hashPassword(password);
  const rawVerificationToken = generateOpaqueToken();

  const user = new User({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: "customer",
    isEmailVerified: false,
    emailVerificationTokenHash: hashToken(rawVerificationToken),
    emailVerificationExpiresAt: new Date(Date.now() + VERIFY_TTL_MS),
  });

  const session = await issueSessionForUser(user);
  const { verificationUrl } = await sendVerificationEmail({
    to: user.email,
    name: user.name,
    token: rawVerificationToken,
  });

  return {
    ...session,
    ...(process.env.NODE_ENV !== "production"
      ? { verificationPreviewToken: rawVerificationToken, verificationUrl }
      : {}),
  };
}

export async function verifyEmailToken(rawToken) {
  if (!rawToken || typeof rawToken !== "string") {
    throw new AppError("Verification token is required", 400);
  }

  const tokenHash = hashToken(rawToken.trim());
  const user = await User.findOne({
    emailVerificationTokenHash: tokenHash,
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select("+emailVerificationTokenHash +emailVerificationExpiresAt");

  if (!user) {
    throw new AppError("Verification link is invalid or has expired", 400);
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = null;
  user.emailVerificationExpiresAt = null;
  await user.save();

  return { user: sanitizeUser(user) };
}

export async function resendVerificationEmail(userId) {
  const user = await User.findById(userId).select(
    "+emailVerificationTokenHash +emailVerificationExpiresAt"
  );
  if (!user) {
    throw new AppError("User not found", 404);
  }
  if (user.isEmailVerified) {
    throw new AppError("Email is already verified", 400);
  }

  const rawVerificationToken = generateOpaqueToken();
  user.emailVerificationTokenHash = hashToken(rawVerificationToken);
  user.emailVerificationExpiresAt = new Date(Date.now() + VERIFY_TTL_MS);
  await user.save();

  const { verificationUrl } = await sendVerificationEmail({
    to: user.email,
    name: user.name,
    token: rawVerificationToken,
  });

  return process.env.NODE_ENV !== "production"
    ? { verificationPreviewToken: rawVerificationToken, verificationUrl }
    : {};
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select("+password +refreshTokens");

  if (!user || !(await comparePassword(password, user.password))) {
    throw new AppError("Invalid email or password", 401);
  }
  if (!user.isActive) {
    throw new AppError("Account is disabled", 403);
  }

  return issueSessionForUser(user);
}

export async function refreshUserSession(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new AppError("Refresh token is missing", 401);
  }

  const decoded = verifyRefreshToken(rawRefreshToken);
  const incomingHash = hashToken(rawRefreshToken);
  const user = await User.findById(decoded.sub).select("+refreshTokens");

  if (!user || !user.isActive) {
    throw new AppError("Account no longer active or not found", 401);
  }

  const now = new Date();
  const storedIndex = (user.refreshTokens || []).findIndex(
    (entry) => entry.tokenHash === incomingHash && entry.expiresAt > now
  );

  if (storedIndex === -1) {
    // Possible token reuse: clear active sessions
    user.refreshTokens = [];
    await user.save();
    throw new AppError("Refresh token is invalid or expired", 401);
  }

  user.refreshTokens.splice(storedIndex, 1);
  return issueSessionForUser(user);
}

export async function logoutUser(rawRefreshToken) {
  if (!rawRefreshToken) return;
  try {
    const decoded = verifyRefreshToken(rawRefreshToken);
    const incomingHash = hashToken(rawRefreshToken);
    await User.findByIdAndUpdate(decoded.sub, {
      $pull: { refreshTokens: { tokenHash: incomingHash } },
    });
  } catch {
    // Even if refresh token is expired/invalid, logout clears client cookies cleanly
  }
}

export async function requestPasswordReset(email) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+passwordResetTokenHash +passwordResetExpiresAt"
  );

  if (!user || !user.isActive) {
    return {};
  }

  const rawResetToken = generateOpaqueToken();
  user.passwordResetTokenHash = hashToken(rawResetToken);
  user.passwordResetExpiresAt = new Date(Date.now() + RESET_TTL_MS);
  await user.save();

  const { resetUrl } = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    token: rawResetToken,
  });

  return process.env.NODE_ENV !== "production"
    ? { resetPreviewToken: rawResetToken, resetUrl }
    : {};
}

export async function resetPassword({ token, password }) {
  const tokenHash = hashToken(token.trim());
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select("+password +passwordResetTokenHash +passwordResetExpiresAt +refreshTokens");

  if (!user) {
    throw new AppError("Password reset link is invalid or has expired", 400);
  }

  user.password = await hashPassword(password);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  user.refreshTokens = [];
  await user.save();

  return { user: sanitizeUser(user) };
}

export async function listAllUsers() {
  const users = await User.find().sort({ createdAt: -1 }).limit(100);
  return users.map(sanitizeUser);
}

export async function updateUserRole(targetUserId, role, actingUserId) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw new AppError("Invalid user ID", 400);
  }
  if (targetUserId === actingUserId.toString() && role !== "super_admin") {
    throw new AppError("Super Admin cannot demote their own active session", 400);
  }

  const user = await User.findByIdAndUpdate(
    targetUserId,
    { role },
    { new: true, runValidators: true }
  );
  if (!user) {
    throw new AppError("User not found", 404);
  }
  return sanitizeUser(user);
}
