import mongoose from "mongoose";

const testimonialSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    roleOrCity: { type: String, trim: true, default: "", maxlength: 100 },
    quote: { type: String, required: true, trim: true, maxlength: 1200 },
    story: { type: String, trim: true, default: "", maxlength: 2500 },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    avatarUrl: { type: String, trim: true, default: "" },
    isAuthorized: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["draft", "pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

testimonialSchema.index({ status: 1, isFeatured: -1, sortOrder: 1 });

export default mongoose.models.Testimonial || mongoose.model("Testimonial", testimonialSchema);
