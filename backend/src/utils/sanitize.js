import sanitizeHtml from "sanitize-html";

export function stripMongoOperators(value) {
  if (Array.isArray(value)) {
    return value.map(stripMongoOperators);
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith("$") || k.includes(".") || k === "__proto__") continue;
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
  return sanitizeHtml(String(input || ""), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img"],
    allowedAttributes: { a: ["href", "title"], img: ["src", "alt", "width", "height"] },
    allowProtocolRelative: false,
  });
}
