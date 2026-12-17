import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    actorType: { type: String, enum: ["admin", "customer", "system"], required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    actorName: { type: String, trim: true, default: "" },
    action: { type: String, required: true, trim: true, index: true },
    entityType: { type: String, trim: true, default: "" },
    entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    summary: { type: String, trim: true, default: "" },
    before: { type: mongoose.Schema.Types.Mixed, default: null },
    after: { type: mongoose.Schema.Types.Mixed, default: null },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "" },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });

export default mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
