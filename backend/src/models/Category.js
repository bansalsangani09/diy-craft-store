import mongoose from "mongoose";

const faqItemSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    shortName: { type: String, required: true, trim: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null, index: true },
    level: { type: Number, enum: [1, 2], default: 1 },
    tagline: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    longDescription: { type: String, trim: true, default: "" },
    difficultyGuide: { type: String, trim: true, default: "" },
    faqs: { type: [faqItemSchema], default: [] },
    image: { type: String, trim: true, default: "" },
    bannerImage: { type: String, trim: true, default: "" },
    accent: { type: String, trim: true, default: "bg-oat text-espresso" },
    startingPrice: { type: Number, min: 0, default: 0 },
    displayOrder: { type: Number, default: 0 },
    seo: {
      title: { type: String, trim: true, default: "" },
      description: { type: String, trim: true, default: "" },
    },
    isActive: { type: Boolean, default: true, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Category || mongoose.model("Category", categorySchema);
