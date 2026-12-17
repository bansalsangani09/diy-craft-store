export function stripMongoOperators(value) {
  if (Array.isArray(value)) {
    return value.map(stripMongoOperators);
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith("$") || k.includes(".")) continue;
      clean[k] = stripMongoOperators(v);
    }
    return clean;
  }
  return value;
}

export function sanitizePlainText(input = "", maxLength = 2000) {
  return String(input || "")
    .replace(/<[^>]*>/g, "")
    .trim()
    .slice(0, maxLength);
}

export function sanitizeRichHtml(input = "") {
  return String(input || "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, "")
    .replace(/javascript:/gi, "");
}
