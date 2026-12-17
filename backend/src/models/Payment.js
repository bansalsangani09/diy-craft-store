import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    gateway: { type: String, default: "razorpay" },
    razorpayOrderId: { type: String, required: true, index: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
    method: { type: String, default: "" },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["created", "authorized", "captured", "failed", "partially_refunded", "refunded"],
      default: "created",
      index: true,
    },
    signatureVerified: { type: Boolean, default: false },
    failureCode: { type: String, default: "" },
    failureReason: { type: String, default: "" },
    capturedAt: { type: Date, default: null },
    refundedAmount: { type: Number, default: 0, min: 0 },
    refundInProgress: {type:mongoose.Schema.Types.ObjectId,ref:"Refund",default:null},
    webhookEventIds: { type: [String], default: [] },
    reconciledAt: { type: Date, default: null },
    reconciliationNote: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
