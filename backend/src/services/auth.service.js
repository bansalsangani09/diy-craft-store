import crypto from "node:crypto";
import mongoose from "mongoose";
import User from "../models/User.js";
import Role from "../models/Role.js";
import Permission from "../models/Permission.js";
import Order from "../models/Order.js";
import AuditLog from "../models/AuditLog.js";
import AppError from "../utils/AppError.js";
import {
  comparePassword,
  hashPassword,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/auth.js";
import { recordAuditLog } from "../utils/audit.js";
import { PERMISSION_CATALOG } from "../utils/constants.js";
import { parsePagination } from "../utils/pagination.js";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_FAILED_LOGINS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

export function sanitizeUser(user, permissionKeys = []) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    role: user.role === 'super_admin' ? 'admin' : user.role,
    roleId: user.roleId || null,
    permissions: permissionKeys,
    status: user.status || (user.isActive ? "active" : "suspended"),
    marketingConsent: Boolean(user.marketingConsent),
    notificationPrefs: user.notificationPrefs || {
      emailMarketing: false,
      smsMarketing: false,
      smsOrderUpdates: true,
    },
    wishlist: user.wishlist || [],
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
  };
}

async function resolvePermissionsArray(user) {
  if (user.role === "super_admin") {
    return PERMISSION_CATALOG.map((p) => p.key);
  }
  if(user.role!=="admin")return [];
  if (user.roleId) {
    const roleDoc = await Role.findById(user.roleId).lean();
    if (roleDoc) return roleDoc.permissionKeys || [];
    return [];
  }
  if (user.role === "admin") {
    const roleDoc = await Role.findOne({ key: "store_manager" }).lean();
    if (roleDoc) return roleDoc.permissionKeys || [];
    return [];
  }
  return [];
}

function pruneAndAddRefreshToken(user, rawRefreshToken, familyId = null) {
  const now = new Date();
  const activeTokens = (user.refreshTokens || []).filter((entry) => entry.expiresAt > now);
  activeTokens.push({
    tokenHash: hashToken(rawRefreshToken),
    familyId: familyId || crypto.randomUUID(),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  user.refreshTokens = activeTokens.slice(-5);
}

async function issueSessionForUser(user, familyId = null) {
  const sid = familyId || crypto.randomUUID();
  const payload = { sub: user._id.toString(), role: user.role === "super_admin" ? "admin" : user.role, sid };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  pruneAndAddRefreshToken(user, refreshToken, sid);
  await user.save();
  const perms = await resolvePermissionsArray(user);
  return { accessToken, refreshToken, user: sanitizeUser(user, perms) };
}

export async function registerUser({ name, email, phone = "", password, marketingConsent = false }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError(
      "An account with this email already exists. Please log in.",
      409,
      "EMAIL_EXISTS"
    );
  }

  const hashedPassword = await hashPassword(password);

  const user = new User({
    name: name.trim(),
    email: normalizedEmail,
    phone: String(phone || "").trim(),
    password: hashedPassword,
    role: "customer",
    status: "active",
    marketingConsent: Boolean(marketingConsent),
    isEmailVerified: false,
  });

  return issueSessionForUser(user);
}

export async function loginUser({ email, password, requireAdmin = false, req = null }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select("+password +refreshTokens");

  if (!user) {
    throw new AppError("Email or password is incorrect.", 401, "INVALID_CREDENTIALS");
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const retryAfterSeconds = Math.max(1, Math.ceil((user.lockedUntil - Date.now()) / 1000));
    throw new AppError(
      `Account temporarily locked due to failed logins. Try again in ${Math.ceil(retryAfterSeconds / 60)} minutes.`,
      423,
      "ACCOUNT_LOCKED",
      { retryAfterSeconds }
    );
  }

  if (!user.isActive || user.status === "suspended" || user.status === "deleted") {
    throw new AppError("Account is suspended or deactivated", 403, "ACCOUNT_SUSPENDED");
  }

  const valid = await comparePassword(password, user.password);
  if (!valid) {
    user.failedLoginCount = (user.failedLoginCount || 0) + 1;
    if (user.failedLoginCount >= MAX_FAILED_LOGINS) {
      user.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
      user.failedLoginCount = 0;
    }
    await user.save();
    throw new AppError("Email or password is incorrect.", 401, "INVALID_CREDENTIALS");
  }

  if (requireAdmin && !["admin", "super_admin"].includes(user.role)) {
    throw new AppError("Admin access required", 403, "FORBIDDEN");
  }

  user.failedLoginCount = 0;
  user.lockedUntil = null;
  user.lastLoginAt = new Date();
  const session = await issueSessionForUser(user);

  if (["admin", "super_admin"].includes(user.role)) {
    await recordAuditLog({
      req,
      actorType: "admin",
      actorId: user._id,
      actorName: user.name,
      action: "admin.login",
      entityType: "admin",
      entityId: user._id,
      summary: `Admin ${user.email} signed in`,
    });
  }

  return session;
}

export async function refreshUserSession(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new AppError("Refresh token is missing", 401, "UNAUTHENTICATED");
  }

  const decoded = verifyRefreshToken(rawRefreshToken);
  const incomingHash = hashToken(rawRefreshToken);
  const user = await User.findById(decoded.sub).select("+refreshTokens");

  if (!user || !user.isActive || user.status === "suspended" || user.status === "deleted") {
    throw new AppError("Account no longer active or not found", 401, "UNAUTHENTICATED");
  }

  const now = new Date();
  const storedIndex = (user.refreshTokens || []).findIndex(
    (entry) => entry.tokenHash === incomingHash && entry.expiresAt > now
  );

  if (storedIndex === -1) {
    // Revoke only this family on replay, not other signed-in devices.
    if(decoded.sid) await User.updateOne({_id:user._id},{$pull:{refreshTokens:{familyId:decoded.sid}}});
    throw new AppError("Refresh token is invalid or expired", 401, "UNAUTHENTICATED");
  }

  const familyId = user.refreshTokens[storedIndex].familyId;
  user.refreshTokens.splice(storedIndex, 1);
  return issueSessionForUser(user, familyId);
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
    // Ignore invalid/expired token during logout
  }
}

export async function updateOwnProfile(userId, { name, phone, marketingConsent, notificationPrefs }) {
  const updates = {};
  if (name !== undefined) updates.name = String(name).trim();
  if (phone !== undefined) updates.phone = String(phone).trim();
  if (marketingConsent !== undefined) updates.marketingConsent = Boolean(marketingConsent);
  if (notificationPrefs && typeof notificationPrefs === "object") {
    updates.notificationPrefs = {
      emailMarketing: Boolean(notificationPrefs.emailMarketing),
      smsMarketing: Boolean(notificationPrefs.smsMarketing),
      smsOrderUpdates: notificationPrefs.smsOrderUpdates !== false,
    };
  }

  const user = await User.findByIdAndUpdate(userId, updates, { new: true, runValidators: true });
  if (!user) throw new AppError("User not found", 404, "NOT_FOUND");
  const perms = await resolvePermissionsArray(user);
  return sanitizeUser(user, perms);
}

export async function changeOwnPassword(userId, { currentPassword, newPassword }) {
  if (typeof currentPassword !== "string" || typeof newPassword !== "string" || newPassword.length < 8 || Buffer.byteLength(newPassword)>72) {
    throw new AppError("Enter your current password and a new password of 8–72 bytes",400,"VALIDATION_ERROR");
  }
  const user = await User.findById(userId).select("+password +refreshTokens");
  if (!user) throw new AppError("User not found", 404, "NOT_FOUND");

  const valid = await comparePassword(currentPassword, user.password);
  if (!valid) {
    throw new AppError("Current password is incorrect", 400, "INVALID_CREDENTIALS");
  }

  user.password = await hashPassword(newPassword);
  user.refreshTokens = [];
  await user.save();
  return { changed: true };
}

export async function requestAccountDeletion(userId) {
  const openOrders = await Order.countDocuments({
    user: userId,
    status: { $in: ["pending_payment", "confirmed", "processing", "packed", "shipped"] },
  });
  if (openOrders > 0) {
    throw new AppError(
      "Cannot delete account while you have orders in progress.",
      409,
      "ORDER_IN_PROGRESS"
    );
  }
  const user = await User.findByIdAndUpdate(
    userId,
    { deletionRequestedAt: new Date() },
    { new: true }
  );
  if (!user) throw new AppError("User not found", 404, "NOT_FOUND");
  return { deletionRequestedAt: user.deletionRequestedAt };
}

export async function listAllUsers() {
  const users = await User.find({ status: { $ne: "deleted" } }).sort({ createdAt: -1 }).limit(100);
  const results = [];
  for (const u of users) {
    results.push(sanitizeUser(u, await resolvePermissionsArray(u)));
  }
  return results;
}

export async function updateUserRole(targetUserId, role, actingUserId, req = null, roleId = null) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw new AppError("Invalid user ID", 400, "VALIDATION_ERROR");
  }
  const target = await User.findById(targetUserId);
  if (!target) throw new AppError("User not found", 404, "NOT_FOUND");

  if (target.role === "super_admin" && role !== "super_admin") {
    const activeSuperAdmins = await User.countDocuments({
      role: "super_admin",
      isActive: true,
      status: "active",
    });
    if (activeSuperAdmins <= 1) {
      throw new AppError("Cannot demote the last active Super Admin", 400, "LAST_SUPER_ADMIN");
    }
  }
  if (targetUserId === actingUserId.toString() && role !== "super_admin") {
    throw new AppError("Super Admin cannot demote their own active session", 400, "VALIDATION_ERROR");
  }

  const before = { role: target.role, roleId: target.roleId };
  target.role = role;
  if (roleId) {
    target.roleId = roleId;
  } else {
    const mappedKey = role === "super_admin" ? "super_admin" : role === "admin" ? "store_manager" : null;
    if (mappedKey) {
      const rDoc = await Role.findOne({ key: mappedKey });
      target.roleId = rDoc?._id || null;
    } else {
      target.roleId = null;
    }
  }
  await target.save();

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUserId,
    action: "admin.role_update",
    entityType: "user",
    entityId: target._id,
    summary: `Updated role for ${target.email} from ${before.role} to ${role}`,
    before,
    after: { role: target.role, roleId: target.roleId },
  });

  return sanitizeUser(target, await resolvePermissionsArray(target));
}

export async function createAdminMember({ name, email, password, roleKey = "store_manager" }, actingUser, req = null) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError("An account with this email already exists", 409, "EMAIL_EXISTS");
  }
  const roleDoc = await Role.findOne({ key: roleKey === "support_agent" ? "support_executive" : roleKey });
  if (!roleDoc) {
    throw new AppError("Role not found", 404, "NOT_FOUND");
  }
  if (!password || password.length < 12) {
    throw new AppError("Admin password must be at least 12 characters", 400, "VALIDATION_ERROR");
  }

  const mappedBaseRole = roleDoc.key === "super_admin" ? "super_admin" : "admin";
  const admin = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: await hashPassword(password),
    role: mappedBaseRole,
    roleId: roleDoc._id,
    status: "active",
    isActive: true,
    isEmailVerified: true,
  });

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    actorName: actingUser.name,
    action: "admin.create",
    entityType: "admin",
    entityId: admin._id,
    summary: `Created admin ${admin.email} with role ${roleDoc.name}`,
    after: { email: admin.email, role: roleDoc.key },
  });

  return sanitizeUser(admin, roleDoc.permissionKeys);
}

export async function deactivateAdminMember(targetId, actingUser, req = null) {
  if (!mongoose.isValidObjectId(targetId)) {
    throw new AppError("Invalid admin ID", 400, "VALIDATION_ERROR");
  }
  const target = await User.findById(targetId).select("+refreshTokens");
  if (!target) throw new AppError("Admin not found", 404, "NOT_FOUND");

  if (target.role === "super_admin") {
    const activeSuperAdmins = await User.countDocuments({
      role: "super_admin",
      isActive: true,
      status: "active",
    });
    if (activeSuperAdmins <= 1) {
      throw new AppError("Cannot deactivate the last active Super Admin", 400, "LAST_SUPER_ADMIN");
    }
  }

  target.isActive = false;
  target.status = "suspended";
  target.refreshTokens = [];
  await target.save();

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    actorName: actingUser.name,
    action: "admin.deactivate",
    entityType: "admin",
    entityId: target._id,
    summary: `Deactivated admin ${target.email}`,
  });

  return sanitizeUser(target, []);
}

export async function listRoles() {
  return Role.find().sort({ isSystem: -1, name: 1 });
}

export async function createRole({ name, description = "", permissionKeys = [] }, actingUser, req = null) {
  const key = String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const validKeys = new Set(PERMISSION_CATALOG.map((p) => p.key));
  const filteredKeys = permissionKeys.filter((k) => validKeys.has(k));

  const role = await Role.create({
    name: name.trim(),
    key,
    description,
    permissionKeys: filteredKeys,
    isSystem: false,
  });

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: "role.create",
    entityType: "role",
    entityId: role._id,
    summary: `Created role ${role.name}`,
    after: { permissionKeys: filteredKeys },
  });

  return role;
}

export async function updateRole(roleId, { name, description, permissionKeys }, actingUser, req = null) {
  const role = await Role.findById(roleId);
  if (!role) throw new AppError("Role not found", 404, "NOT_FOUND");
  const before = { name: role.name, permissionKeys: role.permissionKeys };

  if (name) role.name = name.trim();
  if (description !== undefined) role.description = description;
  if (Array.isArray(permissionKeys)) {
    if (role.key === "super_admin") {
      throw new AppError("Super Admin permissions cannot be reduced", 400, "VALIDATION_ERROR");
    }
    const validKeys = new Set(PERMISSION_CATALOG.map((p) => p.key));
    role.permissionKeys = permissionKeys.filter((k) => validKeys.has(k));
  }
  await role.save();

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: "role.update",
    entityType: "role",
    entityId: role._id,
    summary: `Updated role ${role.name}`,
    before,
    after: { name: role.name, permissionKeys: role.permissionKeys },
  });

  return role;
}

export async function deleteRole(roleId, actingUser, req = null) {
  const role = await Role.findById(roleId);
  if (!role) throw new AppError("Role not found", 404, "NOT_FOUND");
  if (role.isSystem) {
    throw new AppError("System roles cannot be deleted", 400, "VALIDATION_ERROR");
  }
  const assignedCount = await User.countDocuments({ roleId: role._id, status: { $ne: "deleted" } });
  if (assignedCount > 0) {
    throw new AppError("Role is currently assigned to admin users", 409, "ROLE_IN_USE");
  }
  await role.deleteOne();

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: "role.delete",
    entityType: "role",
    entityId: role._id,
    summary: `Deleted role ${role.name}`,
  });
}

export async function listPermissions() {
  return Permission.find().sort({ module: 1, action: 1 });
}

export async function listAuditLogs(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (query.action) filter.action = new RegExp(String(query.action).trim(), "i");
  if (query.entityType) filter.entityType = query.entityType;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}
