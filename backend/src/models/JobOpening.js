import mongoose from "mongoose";

const jobOpeningSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    department: { type: String, trim: true, default: "Operations" },
    location: { type: String, trim: true, default: "Remote / India" },
    employmentType: {
      type: String,
      enum: ["full_time", "part_time", "internship", "contract", "remote"],
      default: "full_time",
    },
    experience: { type: String, trim: true, default: "" },
    description: { type: String, required: true },
    requirements: { type: [String], default: [] },
    applicationDeadline: { type: Date, default: null },
    status: { type: String, enum: ["draft", "open", "closed"], default: "draft", index: true },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

jobOpeningSchema.index({ status: 1, isActive: 1, sortOrder: 1 });

export default mongoose.models.JobOpening || mongoose.model("JobOpening", jobOpeningSchema);
