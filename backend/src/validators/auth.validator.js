const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const VALID_ROLES = ["customer", "admin", "super_admin"];

export function validateRegister(body) {
  const errors = [];
  if (!body.name || typeof body.name !== "string" || body.name.trim().length < 2) {
    errors.push({ field: "name", message: "Name must be at least 2 characters" });
  }
  if (!body.email || typeof body.email !== "string" || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push({ field: "email", message: "Valid email is required" });
  }
  if (!body.password || typeof body.password !== "string" || body.password.length < 8 || Buffer.byteLength(body.password) > 72) {
    errors.push({ field: "password", message: "Use at least 8 characters and no more than 72 bytes" });
  }
  return errors;
}

export function validateLogin(body) {
  const errors = [];
  if (!body.email || typeof body.email !== "string" || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push({ field: "email", message: "Valid email is required" });
  }
  if (!body.password || typeof body.password !== "string") {
    errors.push({ field: "password", message: "Password is required" });
  }
  return errors;
}

export function validateUpdateRole(body) {
  const errors = [];
  if (!body.role || !VALID_ROLES.includes(body.role)) {
    errors.push({ field: "role", message: "Role must be customer, admin, or super_admin" });
  }
  return errors;
}
