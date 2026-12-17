import mongoose from "mongoose";

export function validateAddCartItem(body) {
  const errors = [];
  if (!body.productId || !mongoose.isValidObjectId(body.productId)) {
    errors.push({ field: "productId", message: "Valid productId is required" });
  }
  if (
    body.quantity !== undefined &&
    (!Number.isInteger(body.quantity) || body.quantity < 1 || body.quantity > 10)
  ) {
    errors.push({ field: "quantity", message: "Quantity must be an integer between 1 and 10" });
  }
  return errors;
}

export function validateUpdateCartQuantity(body) {
  const errors = [];
  if (!Number.isInteger(body.quantity) || body.quantity < 0 || body.quantity > 10) {
    errors.push({ field: "quantity", message: "Quantity must be an integer between 0 and 10" });
  }
  return errors;
}
