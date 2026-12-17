import mongoose from "mongoose";

const couponRedemptionSchema = new mongoose.Schema(
  {
    couponId: { type: mongoose.Schema.Types.ObjectId, ref: "Coupon", required: true, index: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    guestEmail: { type: String, lowercase: true, trim: true, default: "" },
    discountAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["claimed", "redeemed", "released"], default: "claimed" },
    claimedAt: { type: Date, default: Date.now },
    redeemedAt: { type: Date, default: null },
    releasedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

couponRedemptionSchema.index({ couponId: 1, userId: 1, status: 1 });

export default mongoose.models.CouponRedemption ||
  mongoose.model("CouponRedemption", couponRedemptionSchema);
