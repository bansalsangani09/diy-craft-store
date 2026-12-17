import mongoose from "mongoose";

const shipmentEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    description: { type: String, default: "" },
    location: { type: String, default: "" },
    at: { type: Date, default: Date.now },
    source: { type: String, enum: ["admin", "courier"], default: "admin" },
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: { type: String },
        quantity: { type: Number, min: 1 },
      },
    ],
    courier: {
      name: { type: String, required: true, trim: true },
      trackingUrlTemplate: { type: String, default: "" },
    },
    trackingNumber: { type: String, required: true, trim: true },
    trackingUrl: { type: String, default: "" },
    weightGrams: { type: Number, default: 1000, min: 1 },
    status: {
      type: String,
      enum: [
        "pending",
        "label_created",
        "picked_up",
        "in_transit",
        "out_for_delivery",
        "delivered",
        "failed_delivery",
        "rto_initiated",
        "rto_delivered",
      ],
      default: "label_created",
      index: true,
    },
    events: { type: [shipmentEventSchema], default: [] },
    dispatchedAt: { type: Date, default: null },
    estimatedDelivery: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
  },
  { timestamps: true }
);

shipmentSchema.index({ "courier.name": 1, trackingNumber: 1 }, { unique: true });

export default mongoose.models.Shipment || mongoose.model("Shipment", shipmentSchema);
