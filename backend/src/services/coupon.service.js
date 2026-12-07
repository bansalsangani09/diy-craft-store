import Coupon from "../models/Coupon.js";
import AppError from "../utils/AppError.js";

export async function validateCouponForSubtotal(rawCode, subtotal) {
  if (!rawCode || typeof rawCode !== "string") {
    throw new AppError("Coupon code is required", 400);
  }

  const code = rawCode.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code, isActive: true });

  if (!coupon) {
    throw new AppError("Invalid or inactive coupon code", 400);
  }
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    throw new AppError("This coupon has expired", 400);
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new AppError("This coupon has reached its usage limit", 400);
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new AppError(
      `Minimum order of $${coupon.minOrderAmount} required for ${coupon.code}`,
      400
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === "percentage") {
    discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount !== null && coupon.maxDiscountAmount !== undefined) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
  } else {
    discountAmount = Math.min(subtotal, coupon.discountValue);
  }

  return { coupon, discountAmount };
}
