const VALID_SKILL_LEVELS = ["beginner", "intermediate", "advanced"];

export function validateCreateProduct(body) {
  const errors = [];
  if (!body.name || typeof body.name !== "string" || body.name.trim().length < 2) {
    errors.push({ field: "name", message: "Product name is required" });
  }
  if (!body.description || typeof body.description !== "string" || body.description.trim().length < 10) {
    errors.push({ field: "description", message: "Description must be at least 10 characters" });
  }
  if (typeof body.category !== "string" || !body.category.trim()) {
    errors.push({ field: "category", message: "Category is required" });
  }
  if (typeof body.price !== "number" || Number.isNaN(body.price) || body.price < 0) {
    errors.push({ field: "price", message: "Price must be a non-negative number" });
  }
  if (body.skillLevel && !VALID_SKILL_LEVELS.includes(body.skillLevel)) {
    errors.push({ field: "skillLevel", message: "Skill level must be beginner, intermediate, or advanced" });
  }
  if (body.stock !== undefined && (typeof body.stock !== "number" || body.stock < 0)) {
    errors.push({ field: "stock", message: "Stock must be a non-negative number" });
  }
  return errors;
}

export function validateUpdateProduct(body) {
  const errors = [];
  if (body.price !== undefined && (typeof body.price !== "number" || Number.isNaN(body.price) || body.price < 0)) {
    errors.push({ field: "price", message: "Price must be a non-negative number" });
  }
  if (body.skillLevel && !VALID_SKILL_LEVELS.includes(body.skillLevel)) {
    errors.push({ field: "skillLevel", message: "Invalid skill level" });
  }
  if (body.stock !== undefined && (typeof body.stock !== "number" || body.stock < 0)) {
    errors.push({ field: "stock", message: "Stock must be a non-negative number" });
  }
  return errors;
}
