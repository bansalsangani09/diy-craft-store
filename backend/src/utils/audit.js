import AuditLog from "../models/AuditLog.js";

const SENSITIVE_KEYS = new Set([
  "password",
  "passwordHash",
  "secret",
  "keySecret",
  "webhookSecret",
  "token",
  "refreshToken",
  "accessToken",
  "twoFactorSecret",
]);

function redactObject(obj) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(redactObject);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(k) || k.toLowerCase().includes("secret")) {
      out[k] = "****";
    } else if (v && typeof v === "object" && !(v instanceof Date)) {
      out[k] = redactObject(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export async function recordAuditLog({
  req = null,
  actorType = "admin",
  actorId = null,
  actorName = "",
  action,
  entityType = "",
  entityId = null,
  summary = "",
  before = null,
  after = null,
}) {
  try {
    await AuditLog.create({
      actorType,
      actorId: actorId || req?.user?._id || null,
      actorName: actorName || req?.user?.name || req?.user?.email || "",
      action,
      entityType,
      entityId,
      summary,
      before: redactObject(before),
      after: redactObject(after),
      ip: req?.ip || "",
      userAgent: String(req?.headers?.["user-agent"] || "").slice(0, 300),
    });
  } catch (err) {
    console.error("AuditLog write failed:", err.message);
  }
}
