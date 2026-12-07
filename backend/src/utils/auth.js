import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import AppError from "./AppError.js";

function getAccessSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError("Server authentication configuration is incomplete", 500);
  }
  return secret;
}

function getRefreshSecret() {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError("Server refresh token configuration is incomplete", 500);
  }
  return secret;
}

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 12);
}

export async function comparePassword(plainPassword, hashedPassword) {
  return bcrypt.compare(plainPassword, hashedPassword);
}

export function signAccessToken(payload) {
  return jwt.sign({ ...payload, type: "access" }, getAccessSecret(), {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  });
}

export function signRefreshToken(payload) {
  return jwt.sign(
    { ...payload, type: "refresh", jti: crypto.randomUUID() },
    getRefreshSecret(),
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
  );
}

export function verifyAccessToken(token) {
  const decoded = jwt.verify(token, getAccessSecret());
  if (decoded.type !== "access") {
    throw new AppError("Invalid access token", 401);
  }
  return decoded;
}

export function verifyRefreshToken(token) {
  const decoded = jwt.verify(token, getRefreshSecret());
  if (decoded.type !== "refresh") {
    throw new AppError("Invalid refresh token", 401);
  }
  return decoded;
}

export function generateOpaqueToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function hashToken(rawToken) {
  return crypto.createHash("sha256").update(String(rawToken)).digest("hex");
}

export function parseCookies(cookieHeader = "") {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  });
  return cookies;
}
