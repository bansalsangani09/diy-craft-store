import mongoose from "mongoose";

const cartVariantSchema = new mongoose.Schema(
  {
    sku: { type: String, trim: true, default: "" },
    name: { type: String, trim: true },
    value: { type: String, trim: true },
    priceDelta: { type: Number, default: 0 },
  },
  { _id: false }
);

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1, max: 10, default: 1 },
    variant: { type: cartVariantSchema, default: null },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: { unique: true, partialFilterExpression: { user: { $type: "objectId" } } },
    },
    cartToken: {
      type: String,
      default: null,
      index: { unique: true, partialFilterExpression: { cartToken: { $type: "string" } } },
    },
    items: { type: [cartItemSchema], default: [] },
    couponCode: { type: String, uppercase: true, trim: true, default: null },
    gift: {
      isGift: { type: Boolean, default: false },
      message: { type: String, trim: true, maxlength: 250, default: "" },
      giftWrap: { type: Boolean, default: false },
      hidePrices: { type: Boolean, default: true },
      recipientName: { type: String, trim: true, maxlength: 80, default: "" },
    },
    shippingPincode: { type: String, trim: true, default: "" },
    lastActivityAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.Cart || mongoose.model("Cart", cartSchema);
