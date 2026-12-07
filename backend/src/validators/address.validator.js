export function validateAddress(body) {
  const errors = [];
  const required = ["fullName", "phone", "streetLine1", "city", "state", "postalCode"];
  required.forEach((field) => {
    if (!body[field] || typeof body[field] !== "string" || body[field].trim().length < 2) {
      errors.push({ field, message: `${field} is required` });
    }
  });
  return errors;
}

export function validateUpdateAddress(body) {
  const errors = [];
  const fields = ["fullName", "phone", "streetLine1", "city", "state", "postalCode"];
  fields.forEach((field) => {
    if (body[field] !== undefined && (typeof body[field] !== "string" || body[field].trim().length < 2)) {
      errors.push({ field, message: `${field} must be valid` });
    }
  });
  return errors;
}
