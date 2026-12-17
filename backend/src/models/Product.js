import mongoose from "mongoose";

const variantSchema = new mongoose.Schema(
  {
    sku: { type: String, trim: true, uppercase: true, default: "" },
    name: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
    priceDelta: { type: Number, default: 0 },
    salePrice: { type: Number, default: null },
    weightGrams: { type: Number, default: 800, min: 1 },
    stock: { type: Number, default: 0, min: 0 },
    reserved: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const whatsInsideItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: String, trim: true, default: "1" },
    note: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const bundleItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    variantSku: { type: String, default: null },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["kit", "bundle"], default: "kit", index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, trim: true, uppercase: true, sparse: true },
    description: { type: String, required: true, trim: true },
    longDescription: { type: String, trim: true, default: "" },
    category: { type: String, required: true, lowercase: true, trim: true, index: true },
    categoryRef: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    categoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
    categoryLabel: { type: String, trim: true },
    tags: { type: [String], default: [] },
    // Stored as integer paise (1 INR = 100 paise)
    price: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, default: null, min: 0 },
    saleStartsAt: { type: Date, default: null },
    saleEndsAt: { type: Date, default: null },
    gstRate: { type: Number, default: 12, min: 0, max: 28 },
    hsnCode: { type: String, trim: true, default: "9503" },
    images: { type: [String], default: [] },
    videos: [
      {
        title: { type: String, trim: true },
        url: { type: String, trim: true },
        language: { type: String, default: "English" },
      },
    ],
    skillLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    estimatedDuration: { type: String, trim: true, default: "" },
    estimatedTimeMinutes: { type: Number, default: 120, min: 5 },
    participants: { type: Number, default: 1, min: 1, max: 10 },
    messLevel: { type: String, enum: ["low", "medium", "high"], default: "low" },
    spaceNeeded: { type: String, trim: true, default: "Tabletop" },
    kitContents: { type: [String], default: [] },
    whatsInside: { type: [whatsInsideItemSchema], default: [] },
    notIncluded: { type: [String], default: [] },
    safetyNotes: { type: String, trim: true, default: "" },
    variants: { type: [variantSchema], default: [] },
    bundleItems: { type: [bundleItemSchema], default: [] },
    bundlePricing: {
      mode: { type: String, enum: ["fixed", "percent"], default: "fixed" },
      fixedPrice: { type: Number, default: null },
      discountPercent: { type: Number, default: null },
    },
    stock: { type: Number, default: 0, min: 0 },
    reserved: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    trackInventory: { type: Boolean, default: true },
    allowBackorder: { type: Boolean, default: false },
    badge: { type: String, default: null },
    isFeatured: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    ratingBreakdown: {
      1: { type: Number, default: 0 },
      2: { type: Number, default: 0 },
      3: { type: Number, default: 0 },
      4: { type: Number, default: 0 },
      5: { type: Number, default: 0 },
    },
    soldCount: { type: Number, default: 0, min: 0 },
    seo: {
      title: { type: String, trim: true, default: "" },
      description: { type: String, trim: true, default: "" },
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "published",
      index: true,
    },
    publishedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

productSchema.index({ name: "text", description: "text", categoryLabel: "text", sku: "text", tags: "text" });

export default mongoose.models.Product || mongoose.model("Product", productSchema);
