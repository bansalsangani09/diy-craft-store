import mongoose from "mongoose";

const contactMessageSchema = new mongoose.Schema(
  {
    referenceNumber: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: "" },
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    orderNumber: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["new", "read", "in_progress", "resolved", "closed"], default: "new", index: true },
    adminResponse: { type: String, trim: true, default: "", maxlength: 2000 },
    respondedAt: { type: Date, default: null },
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    ip: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.ContactMessage ||
  mongoose.model("ContactMessage", contactMessageSchema);
