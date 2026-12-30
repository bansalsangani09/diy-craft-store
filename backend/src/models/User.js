import mongoose from "mongoose";

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    familyId: { type: String, default: null },
    expiresAt: { type: Date, required: true },
  },
  { _id: false }
);

const supportNoteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true, maxlength: 500 },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    adminName: { type: String, trim: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"],
    },
    phone: { type: String, trim: true, default: "" },
    password: { type: String, required: true, minlength: 8, select: false },
    role: {
      type: String,
      enum: ["customer", "content_manager", "admin", "super_admin"],
      default: "customer",
    },
    roleId: { type: mongoose.Schema.Types.ObjectId, ref: "Role", default: null },
    status: {
      type: String,
      enum: ["active", "suspended", "deleted"],
      default: "active",
      index: true,
    },
    suspendedReason: { type: String, trim: true, default: "" },
    failedLoginCount: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    marketingConsent: { type: Boolean, default: false },
    notificationPrefs: {
      emailMarketing: { type: Boolean, default: false },
      smsMarketing: { type: Boolean, default: false },
      smsOrderUpdates: { type: Boolean, default: true },
    },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String, select: false, default: null },
    emailVerificationExpiresAt: { type: Date, select: false, default: null },
    passwordResetTokenHash: { type: String, select: false, default: null },
    passwordResetExpiresAt: { type: Date, select: false, default: null },
    refreshTokens: { type: [refreshTokenSchema], select: false, default: [] },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    tags: { type: [String], default: [] },
    supportNotes: { type: [supportNoteSchema], default: [] },
    deletionRequestedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", userSchema);
