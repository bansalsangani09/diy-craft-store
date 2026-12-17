import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    discountType: {
      type: String,
      enum: ["percentage", "fixed", "free_shipping"],
      required: true,
    },
    discountValue: { type: Number, required: true, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscountAmount: { type: Number, default: null, min: 0 },
    startsAt: { type: Date, default: null },
    usageLimit: { type: Number, default: null, min: 1 },
    usageLimitPerCustomer: { type: Number, default: null, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    appliesTo: { type: String, enum: ["all", "products", "categories"], default: "all" },
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    categorySlugs: { type: [String], default: [] },
    excludeSaleItems: { type: Boolean, default: false },
    excludeBundles: { type: Boolean, default: false },
    firstOrderOnly: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Coupon || mongoose.model("Coupon", couponSchema);
