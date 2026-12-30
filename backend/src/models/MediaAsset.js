import mongoose from "mongoose";

const mediaAssetSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    originalName: { type: String, trim: true, default: "" },
    mimeType: { type: String, trim: true, default: "image/jpeg" },
    kind: {
      type: String,
      enum: ["image", "banner", "video", "document", "resume"],
      default: "image",
      index: true,
    },
    size: { type: Number, default: 0 },
    url: { type: String, trim: true, default: "" },
    alt: { type: String, trim: true, default: "" },
    storageProvider: {
      type: String,
      enum: ["external", "cloudinary", "inline_private"],
      default: "external",
    },
    publicId: { type: String, trim: true, default: "" },
    isPrivate: { type: Boolean, default: false, index: true },
    dataBase64: { type: String, default: "", select: false },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

mediaAssetSchema.index({ isPrivate: 1, kind: 1, createdAt: -1 });

export default mongoose.models.MediaAsset || mongoose.model("MediaAsset", mediaAssetSchema);
