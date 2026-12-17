import mongoose from "mongoose";

const stockMovementSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    variantSku: { type: String, default: null },
    type: {
      type: String,
      enum: ["receive", "adjust", "reserve", "release", "sale", "return", "damage", "correction"],
      default: "adjust",
    },
    delta: { type: Number, required: true },
    reservedDelta: { type: Number, default: 0 },
    previousStock: { type: Number, required: true, min: 0 },
    newStock: { type: Number, required: true, min: 0 },
    reservedAfter: { type: Number, default: 0, min: 0 },
    reason: { type: String, trim: true, default: "adjustment" },
    note: { type: String, trim: true, maxlength: 300, default: "" },
    refType: { type: String, enum: ["order", "refund", "admin", "import", "job"], default: "admin" },
    refId: { type: mongoose.Schema.Types.ObjectId, default: null },
    actorType: { type: String, enum: ["admin", "system", "customer", "guest"], default: "admin" },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export default mongoose.models.StockMovement ||
  mongoose.model("StockMovement", stockMovementSchema);
