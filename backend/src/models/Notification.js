import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipientType: { type: String, enum: ["customer", "guest", "admin"], required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    email: { type: String, lowercase: true, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    channel: { type: String, enum: ["email", "sms", "in_app"], required: true },
    template: { type: String, required: true, trim: true },
    templateVersion: { type: Number, default: 1 },
    subject: { type: String, default: "" },
    body: { type: String, default: "" },
    relatedType: { type: String, enum: ["order", "refund", "user", "review", "inventory", "system"], default: "system" },
    relatedId: { type: mongoose.Schema.Types.ObjectId, default: null },
    status: { type: String, enum: ["queued", "sent", "failed", "skipped_no_smtp"], default: "queued", index: true },
    attempts: { type: Number, default: 0 },
    providerMessageId: { type: String, default: "" },
    lastError: { type: String, default: "" },
    sentAt: { type: Date, default: null },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, channel: 1, createdAt: -1 });

export default mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
