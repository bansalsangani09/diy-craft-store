import crypto from "node:crypto";
import { stripMongoOperators } from "../utils/sanitize.js";

export function attachRequestId(req, res, next) {
  const id = req.headers["x-request-id"] || `req_${crypto.randomUUID().slice(0, 12)}`;
  req.requestId = String(id);
  res.setHeader("X-Request-Id", req.requestId);
  next();
}

export function sanitizeInputs(req, _res, next) {
  if (req.body && !req.originalUrl.includes("webhook")) {
    req.body = stripMongoOperators(req.body);
  }
  if (req.query) {
    req.query = stripMongoOperators(req.query);
  }
  next();
}
