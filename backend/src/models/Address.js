import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    label: { type: String, enum: ["Home", "Work", "Other"], default: "Home" },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    streetLine1: { type: String, required: true, trim: true, maxlength: 150 },
    streetLine2: { type: String, trim: true, default: "", maxlength: 150 },
    landmark: { type: String, trim: true, default: "", maxlength: 80 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    stateCode: { type: String, trim: true, default: "" },
    postalCode: { type: String, required: true, trim: true, maxlength: 20 },
    country: { type: String, trim: true, default: "IN", maxlength: 60 },
    isDefault: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Address || mongoose.model("Address", addressSchema);
