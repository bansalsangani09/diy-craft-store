import mongoose from "mongoose";

const refundSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment", default: null },
    source: {
      type: String,
      enum: ["customer_request", "cancellation", "admin", "duplicate_payment"],
      required: true,
    },
    reason: {
      type: String,
      enum: ["damaged", "missing_item", "wrong_item", "cancelled", "duplicate_payment", "other"],
      required: true,
    },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    photos: { type: [String], default: [] },
    requestedBy: {
      type: { type: String, enum: ["customer", "admin", "system"], default: "customer" },
      id: { type: mongoose.Schema.Types.ObjectId, default: null },
    },
    amount: { type: Number, default: null, min: 0 },
    restock: { type: Boolean, default: false },
    resolution: { type: String, enum: ["refund", "replacement"], default: "refund" },
    status: {
      type: String,
      enum: ["requested", "approved", "rejected", "processing", "processed", "failed"],
      default: "requested",
      index: true,
    },
    razorpayRefundId: { type: String, unique: true, sparse: true },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    decidedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, default: "" },
    processedAt: { type: Date, default: null },
    failureReason: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Refund || mongoose.model("Refund", refundSchema);
