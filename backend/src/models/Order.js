import mongoose from "mongoose";

const addressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    streetLine1: { type: String, required: true },
    streetLine2: { type: String, default: "" },
    landmark: { type: String, default: "" },
    city: { type: String, required: true },
    state: { type: String, required: true },
    stateCode: { type: String, default: "" },
    postalCode: { type: String, required: true },
    country: { type: String, default: "IN" },
  },
  { _id: false }
);

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    slug: { type: String, required: true },
    sku: { type: String, default: "" },
    image: { type: String, default: "" },
    variantValue: { type: String, default: null },
    variantLabel: { type: String, default: null },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    hsnCode: String,
    taxRate: { type: Number, default: 12 },
    taxAmount: { type: Number, default: 0, min: 0 },
    lineTotal: { type: Number, default: 0, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const timelineEntrySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    at: { type: Date, default: Date.now },
    actorType: { type: String, enum: ["customer", "admin", "system", "guest"], default: "system" },
    actorId: { type: mongoose.Schema.Types.ObjectId, default: null },
    note: { type: String, default: "" },
  },
  { _id: false }
);

const orderNoteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, maxlength: 500 },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    adminName: { type: String, default: "" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, uppercase: true, trim: true },
    checkoutRevision: { type:String, unique:true, sparse:true },
    idempotencyKey: { type: String, unique: true, sparse: true, trim: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    guest: {
      email: { type: String, lowercase: true, trim: true },
      phone: { type: String, trim: true },
      tokenHash: { type: String, select: false },
    },
    customer: {
      name: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
    },
    customerEmail: { type: String, trim: true, index: true },
    items: { type: [orderItemSchema], required: true },
    shippingAddress: { type: addressSnapshotSchema, required: true },
    billingAddress: { type: addressSnapshotSchema, required: true },
    shippingMethod: {
      id: { type: String, default: "standard" },
      label: { type: String, default: "Standard Shipping" },
      estimatedDays: { type: String, default: "4–7 business days" },
    },
    pricing: {
      itemsSubtotal: { type: Number, default: 0, min: 0 },
      discountTotal: { type: Number, default: 0, min: 0 },
      shippingFee: { type: Number, default: 0, min: 0 },
      giftWrapFee: { type: Number, default: 0, min: 0 },
      taxTotal: { type: Number, default: 0, min: 0 },
      taxBreakup: {
        cgst: { type: Number, default: 0 },
        sgst: { type: Number, default: 0 },
        igst: { type: Number, default: 0 },
      },
      grandTotal: { type: Number, default: 0, min: 0 },
      taxInclusive: { type: Boolean, default: true },
    },
    // Top-level aliases kept for compatibility
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    coupon: { type: mongoose.Schema.Types.ObjectId, ref: "Coupon", default: null },
    couponCode: { type: String, default: null },
    gift: {
      isGift: { type: Boolean, default: false },
      message: { type: String, default: "" },
      giftWrap: { type: Boolean, default: false },
      hidePrices: { type: Boolean, default: true },
      recipientName: { type: String, default: "" },
    },
    status: {
      type: String,
      enum: [
        "pending_payment",
        "pending",
        "confirmed",
        "processing",
        "packed",
        "shipped",
        "delivered",
        "cancelled",
      ],
      default: "pending_payment",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "failed", "partially_refunded", "refunded"],
      default: "unpaid",
      index: true,
    },
    razorpayOrderId: { type: String, sparse: true, unique: true },
    captureClaim: {type:String, select:false},
    reservationExpiresAt: { type: Date, default: null, index: true },
    invoice: {
      number: { type: String, sparse: true, unique: true },
      financialYear: { type: String, default: "" },
      issuedAt: { type: Date, default: null },
    },
    timeline: { type: [timelineEntrySchema], default: [] },
    notes: { type: [orderNoteSchema], default: [] },
    cancellation: {
      by: { type: String, default: null },
      reason: { type: String, default: "" },
      note: { type: String, default: "" },
      at: { type: Date, default: null },
    },
    placedAt: { type: Date, default: Date.now },
    confirmedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model("Order", orderSchema);
