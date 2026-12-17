import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";
import CouponRedemption from "../models/CouponRedemption.js";
import Order from "../models/Order.js";
import AppError from "../utils/AppError.js";
import { roundHalfUp } from "../utils/money.js";

export async function validateCouponForCart({
  rawCode,
  items = [],
  userId = null,
  guestEmail = "",
}) {
  if (!rawCode || typeof rawCode !== "string") {
    throw new AppError("Coupon code is required", 400, "VALIDATION_ERROR");
  }

  const code = rawCode.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code, deletedAt: null });

  if (!coupon || !coupon.isActive) {
    throw new AppError("Coupon code not found or inactive.", 404, "COUPON_NOT_FOUND");
  }

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    throw new AppError("This coupon is not active yet.", 409, "COUPON_NOT_STARTED");
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    throw new AppError("This coupon has expired.", 409, "COUPON_EXPIRED");
  }
  if (coupon.usageLimit != null && coupon.usedCount + await CouponRedemption.countDocuments({couponId:coupon._id,status:"claimed"}) >= coupon.usageLimit) {
    throw new AppError("This coupon has reached its usage limit.", 409, "COUPON_USAGE_LIMIT");
  }

  if (coupon.firstOrderOnly) {
    const orderFilter = { status: { $in: ["confirmed", "processing", "packed", "shipped", "delivered"] } };
    if (userId) orderFilter.user = userId;
    else if (guestEmail) orderFilter.customerEmail = guestEmail.toLowerCase();

    if (userId || guestEmail) {
      const priorCount = await Order.countDocuments(orderFilter);
      if (priorCount > 0) {
        throw new AppError("This coupon is valid for first orders only.", 409, "COUPON_FIRST_ORDER_ONLY");
      }
    }
  }

  if (coupon.usageLimitPerCustomer && (userId || guestEmail)) {
    const redFilter = {
      couponId: coupon._id,
      status: { $in: ["claimed", "redeemed"] },
      ...(userId ? { userId } : { guestEmail: guestEmail.toLowerCase() }),
    };
    const userRedemptions = await CouponRedemption.countDocuments(redFilter);
    if (userRedemptions >= coupon.usageLimitPerCustomer) {
      throw new AppError("You have already used this coupon.", 409, "COUPON_ALREADY_USED");
    }
  }

  const eligibleLines = items.filter((item) => {
    const prod = item.product;
    if (!prod) return false;
    if (coupon.excludeSaleItems && prod.salePrice && prod.salePrice < prod.price) return false;
    if (coupon.excludeBundles && prod.type === "bundle") return false;
    if (coupon.appliesTo === "products" && coupon.productIds?.length > 0) {
      const prodId = String(prod._id || prod.id);
      if (!coupon.productIds.map(String).includes(prodId)) return false;
    }
    if (coupon.appliesTo === "categories" && coupon.categorySlugs?.length > 0) {
      if (!coupon.categorySlugs.includes(prod.category)) return false;
    }
    return true;
  });

  if (eligibleLines.length === 0 && items.length > 0) {
    throw new AppError("Coupon does not apply to items in your cart.", 409, "COUPON_NOT_APPLICABLE");
  }

  const eligibleSubtotal = eligibleLines.reduce((sum, item) => sum + item.lineSubtotal, 0);
  const fullSubtotal = items.reduce((sum, item) => sum + item.lineSubtotal, 0);

  if (fullSubtotal < coupon.minOrderAmount) {
    const shortfall = coupon.minOrderAmount - fullSubtotal;
    throw new AppError(
      `Add items worth ₹${Math.ceil(shortfall / 100)} more to use ${coupon.code}.`,
      409,
      "COUPON_MIN_ORDER",
      { shortfall }
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === "percentage") {
    discountAmount = roundHalfUp((eligibleSubtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount !== null && coupon.maxDiscountAmount !== undefined) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
  } else if (coupon.discountType === "fixed") {
    discountAmount = Math.min(eligibleSubtotal, coupon.discountValue);
  }

  return { coupon, discountAmount, eligibleLineIds: new Set(eligibleLines.map((l) => l.lineKey)) };
}

export async function listCouponsAdmin() {
  return Coupon.find({ deletedAt: null }).sort({ createdAt: -1 });
}

export async function createCouponAdmin(payload) {
  const code = String(payload.code || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{4,20}$/.test(code)) {
    throw new AppError("Coupon code must be 4–20 alphanumeric characters", 400, "VALIDATION_ERROR");
  }
  const existing = await Coupon.findOne({ code });
  if (existing) {
    throw new AppError("Coupon code already exists", 409, "COUPON_CODE_EXISTS");
  }

  return Coupon.create({
    ...payload,
    code,
    name: payload.name || code,
    discountValue: Number(payload.discountValue),
    minOrderAmount: Number(payload.minOrderAmount || 0),
    maxDiscountAmount: payload.maxDiscountAmount ? Number(payload.maxDiscountAmount) : null,
  });
}

export async function updateCouponAdmin(id, payload) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid coupon ID", 400, "VALIDATION_ERROR");
  }
  const coupon = await Coupon.findById(id);
  if (!coupon) throw new AppError("Coupon not found", 404, "NOT_FOUND");

  if (coupon.usedCount > 0 && payload.discountType && payload.discountType !== coupon.discountType) {
    throw new AppError("Cannot change discount type after first redemption", 409, "CONFLICT");
  }

  Object.assign(coupon, payload);
  await coupon.save();
  return coupon;
}

export async function toggleCouponActive(id, isActive) {
  const coupon = await Coupon.findByIdAndUpdate(id, { isActive: Boolean(isActive) }, { new: true });
  if (!coupon) throw new AppError("Coupon not found", 404, "NOT_FOUND");
  return coupon;
}

export async function listCouponRedemptions(couponId) {
  return CouponRedemption.find({ couponId })
    .sort({ createdAt: -1 })
    .populate("orderId", "orderNumber totalAmount status")
    .populate("userId", "name email");
}
