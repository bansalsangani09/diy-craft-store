import mongoose from "mongoose";

const stockMovementSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    delta: { type: Number, required: true },
    previousStock: { type: Number, required: true, min: 0 },
    newStock: { type: Number, required: true, min: 0 },
    reason: {
      type: String,
      enum: ["restock", "adjustment", "order", "return", "initial"],
      default: "adjustment",
    },
    note: { type: String, trim: true, maxlength: 240, default: "" },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export default mongoose.models.StockMovement ||
  mongoose.model("StockMovement", stockMovementSchema);
