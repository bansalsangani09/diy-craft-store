export function validateCreateCategory(body) {
  const errors = [];
  if (!body.name || typeof body.name !== "string" || body.name.trim().length < 2) {
    errors.push({ field: "name", message: "Category name is required" });
  }
  if (!body.shortName || typeof body.shortName !== "string") {
    errors.push({ field: "shortName", message: "Short name is required" });
  }
  if (
    body.startingPrice !== undefined &&
    (typeof body.startingPrice !== "number" || body.startingPrice < 0)
  ) {
    errors.push({ field: "startingPrice", message: "Starting price must be non-negative" });
  }
  return errors;
}

export function validateUpdateCategory(body) {
  const errors = [];
  if (
    body.startingPrice !== undefined &&
    (typeof body.startingPrice !== "number" || body.startingPrice < 0)
  ) {
    errors.push({ field: "startingPrice", message: "Starting price must be non-negative" });
  }
  return errors;
}
