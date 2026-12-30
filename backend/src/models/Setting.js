import mongoose from "mongoose";

const settingSchema = new mongoose.Schema(
  {
    group: {
      type: String,
      required: true,
      unique: true,
      enum: [
        "store",
        "tax",
        "payment",
        "shipping",
        "checkout",
        "notifications",
        "system",
        "homepage",
        "about",
        "navigation",
        "seo",
        "shippingZones",
        "shippingMethods",
      ],
    },
    values: { type: mongoose.Schema.Types.Mixed, default: {} },
    version: { type: Number, default: 1 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Setting || mongoose.model("Setting", settingSchema);
