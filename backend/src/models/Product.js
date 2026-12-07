import mongoose from "mongoose";

const variantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
    priceDelta: { type: Number, default: 0 },
    stock: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, trim: true, uppercase: true, sparse: true },
    description: { type: String, required: true, trim: true },
    longDescription: { type: String, trim: true },
    category: { type: String, required: true, lowercase: true, trim: true, index: true },
    categoryRef: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    categoryLabel: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    images: { type: [String], default: [] },
    skillLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    estimatedDuration: { type: String, trim: true },
    kitContents: { type: [String], default: [] },
    variants: { type: [variantSchema], default: [] },
    stock: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    badge: { type: String, default: null },
    isFeatured: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", description: "text", categoryLabel: "text", sku: "text" });

export default mongoose.models.Product || mongoose.model("Product", productSchema);
