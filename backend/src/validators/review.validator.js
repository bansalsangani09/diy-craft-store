export function validateReview(body) {
  const errors = [];
  if (typeof body.rating !== "number" || body.rating < 1 || body.rating > 5) {
    errors.push({ field: "rating", message: "Rating must be between 1 and 5" });
  }
  if (!body.comment || typeof body.comment !== "string" || body.comment.trim().length < 5) {
    errors.push({ field: "comment", message: "Review comment must be at least 5 characters" });
  }
  return errors;
}
