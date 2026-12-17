import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    imageDesktop: {
      url: { type: String, required: true },
      alt: { type: String, default: "" },
    },
    imageMobile: {
      url: { type: String, default: "" },
      alt: { type: String, default: "" },
    },
    heading: { type: String, trim: true, maxlength: 120, default: "" },
    subheading: { type: String, trim: true, maxlength: 240, default: "" },
    ctaLabel: { type: String, trim: true, maxlength: 40, default: "" },
    ctaLink: { type: String, trim: true, default: "/shop" },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.models.Banner || mongoose.model("Banner", bannerSchema);
