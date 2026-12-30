import mongoose from "mongoose";

const blogPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    excerpt: { type: String, trim: true, default: "", maxlength: 400 },
    content: { type: String, required: true },
    featuredImage: {
      url: { type: String, default: "" },
      alt: { type: String, default: "" },
    },
    category: { type: String, trim: true, default: "Craft Guides", index: true },
    tags: { type: [String], default: [] },
    authorName: { type: String, trim: true, default: "Hunarloom Editorial" },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    isFeatured: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    sortOrder: { type: Number, default: 0 },
    seo: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

blogPostSchema.index({ status: 1, publishedAt: -1 });
blogPostSchema.index({ title: "text", excerpt: "text", category: "text", tags: "text" });

export default mongoose.models.BlogPost || mongoose.model("BlogPost", blogPostSchema);
