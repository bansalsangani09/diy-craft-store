import mongoose from "mongoose";

export function validateAddCartItem(body) {
  const errors = [];
  if (!body.productId || !mongoose.isValidObjectId(body.productId)) {
    errors.push({ field: "productId", message: "Valid productId is required" });
  }
  if (
    body.quantity !== undefined &&
    (!Number.isInteger(body.quantity) || body.quantity < 1 || body.quantity > 99)
  ) {
    errors.push({ field: "quantity", message: "Quantity must be an integer between 1 and 99" });
  }
  return errors;
}

export function validateUpdateCartQuantity(body) {
  const errors = [];
  if (!Number.isInteger(body.quantity) || body.quantity < 0 || body.quantity > 99) {
    errors.push({ field: "quantity", message: "Quantity must be an integer between 0 and 99" });
  }
  return errors;
}
