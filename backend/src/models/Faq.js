import mongoose from "mongoose";

const faqSchema = new mongoose.Schema(
  {
    group: {
      type: String,
      enum: ["ordering", "shipping", "kits", "payments", "returns"],
      default: "kits",
      index: true,
    },
    question: { type: String, required: true, trim: true, maxlength: 200 },
    answer: { type: String, required: true, trim: true, maxlength: 2000 },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Faq || mongoose.model("Faq", faqSchema);
