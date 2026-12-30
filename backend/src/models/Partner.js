import mongoose from "mongoose";

const partnerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: {
      type: String,
      enum: ["client", "partner", "alliance", "collaboration"],
      default: "partner",
      index: true,
    },
    logoUrl: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "", maxlength: 800 },
    websiteUrl: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

partnerSchema.index({ status: 1, isActive: 1, sortOrder: 1 });

export default mongoose.models.Partner || mongoose.model("Partner", partnerSchema);
