import mongoose from "mongoose";

const pageRevisionSchema = new mongoose.Schema(
  {
    body: { type: String, required: true },
    at: { type: Date, default: Date.now },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { _id: false }
);

const pageSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["page", "post"], default: "page" },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    seo: {
      title: { type: String, default: "" },
      description: { type: String, default: "" },
    },
    status: { type: String, enum: ["draft", "published"], default: "published" },
    approvalStatus: {
      type: String,
      enum: ["draft", "pending_approval", "approved"],
      default: "draft",
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    approvedAt: { type: Date, default: null },
    lastReviewedAt: { type: Date, default: null },
    publishedAt: { type: Date, default: Date.now },
    revisions: { type: [pageRevisionSchema], default: [] },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Page || mongoose.model("Page", pageSchema);
