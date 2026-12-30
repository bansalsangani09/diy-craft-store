import User from "../models/User.js";
import Role from "../models/Role.js";
import AppError from "../utils/AppError.js";
import { parseCookies, verifyAccessToken } from "../utils/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { DEFAULT_ROLES, PERMISSION_CATALOG } from "../utils/constants.js";
import { recordAuditLog } from "../utils/audit.js";

const ALL_PERMISSION_KEYS = PERMISSION_CATALOG.map((p) => p.key);

export async function resolveUserPermissions(user) {
  if (user.role === "super_admin") {
    return new Set(ALL_PERMISSION_KEYS);
  }
  if (user.role !== "admin" && user.role !== "content_manager") return new Set();
  if (user.roleId) {
    const roleDoc = await Role.findById(user.roleId).lean();
    if (roleDoc) {
      return new Set(roleDoc.permissionKeys || []);
    }
    return new Set();
  }
  if (user.role === "content_manager") {
    const cmRole = await Role.findOne({ key: "content_manager" }).lean();
    if (cmRole) return new Set(cmRole.permissionKeys || []);
    return new Set(DEFAULT_ROLES.find((role) => role.key === "content_manager").permissionKeys);
  }
  if (user.role === "admin") {
    const storeManager = await Role.findOne({ key: "store_manager" }).lean();
    if (storeManager) {
      return new Set(storeManager.permissionKeys || []);
    }
    return new Set();
  }
  return new Set();
}

function extractAccessToken(req) {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies.accessToken || "";
}

function sessionOwner({sub, sid}) {
  if (!sid) return null;
  return User.findOne({ _id: sub, refreshTokens: { $elemMatch: { familyId: sid, expiresAt: { $gt: new Date() } } } });
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    throw new AppError("Authentication required", 401, "UNAUTHENTICATED");
  }

  const decoded = verifyAccessToken(token);
  const user = await sessionOwner(decoded);
  if (!user || !user.isActive || user.status === "suspended" || user.status === "deleted") {
    throw new AppError("Account no longer active or suspended", 401, "UNAUTHENTICATED");
  }

  req.user = user;
  req.permissions = await resolveUserPermissions(user);
  next();
});

export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  const token = extractAccessToken(req);
  if (!token) {
    req.user = null;
    req.permissions = new Set();
    return next();
  }

  try {
    const decoded = verifyAccessToken(token);
    const user = await sessionOwner(decoded);
    if (user && user.isActive && user.status !== "suspended" && user.status !== "deleted") {
      req.user = user;
      req.permissions = await resolveUserPermissions(user);
    }
  } catch {
    req.user = null;
    req.permissions = new Set();
  }
  next();
});

export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401, "UNAUTHENTICATED"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to perform this action", 403, "FORBIDDEN"));
    }
    next();
  };
}

export function requirePermission(...requiredKeys) {
  return async (req, _res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401, "UNAUTHENTICATED"));
    }
    if (req.user.role === "super_admin") {
      return next();
    }
    const hasAny = requiredKeys.some((key) => req.permissions?.has(key));
    if (!hasAny) {
      await recordAuditLog({
        req,
        actorType: "admin",
        actorId: req.user._id,
        actorName: req.user.name || req.user.email,
        action: "permission.denied",
        entityType: "route",
        summary: `Denied ${requiredKeys.join(",")} on ${req.method} ${req.originalUrl}`,
      });
      return next(new AppError("You do not have permission to perform this action", 403, "FORBIDDEN"));
    }
    next();
  };
}
