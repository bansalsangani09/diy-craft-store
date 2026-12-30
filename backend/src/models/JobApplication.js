import mongoose from "mongoose";

const jobApplicationSchema = new mongoose.Schema(
  {
    referenceNumber: { type: String, required: true, unique: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "JobOpening", default: null, index: true },
    jobTitle: { type: String, required: true, trim: true },
    applicantName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: "" },
    portfolioUrl: { type: String, trim: true, default: "" },
    coverLetter: { type: String, trim: true, default: "", maxlength: 3000 },
    resumeMedia: { type: mongoose.Schema.Types.ObjectId, ref: "MediaAsset", default: null },
    resumeFileName: { type: String, default: "" },
    status: {
      type: String,
      enum: ["new", "reviewing", "shortlisted", "rejected", "hired"],
      default: "new",
      index: true,
    },
    notes: { type: String, trim: true, default: "", maxlength: 2000 },
    ip: { type: String, default: "" },
  },
  { timestamps: true }
);

jobApplicationSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.JobApplication ||
  mongoose.model("JobApplication", jobApplicationSchema);
