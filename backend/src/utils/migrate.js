import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Permission from "../models/Permission.js";
import Role from "../models/Role.js";
import Setting from "../models/Setting.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import { DEFAULT_ROLES, PERMISSION_CATALOG } from "./constants.js";

export const DEFAULT_SETTINGS = [
  {
    group: "store",
    values: {
      legalName: "Craft & Create (fictional demo business)",
      displayName: "Craft & Create",
      gstin: "",
      registeredAddress: "Sample address, India",
      supportEmail: "studio@example.test",
      supportPhone: "",
      workingHours: "Mon–Sat, 10:00 AM – 6:30 PM IST",
      whatsappNumber: "",
    },
  },
  {
    group: "tax",
    values: {
      pricesIncludeTax: true,
      defaultGstRate: 12,
      homeStateCode: "24",
      invoicePrefix: "INV",
    },
  },
  {
    group: "payment",
    values: {
      gateway: "razorpay",
      keyId: process.env.RAZORPAY_KEY_ID || "",
      enabledMethods: ["upi", "card", "netbanking", "wallet"],
      reservationMinutes: 15,
      refundWindowHours: 48,
      codEnabled: false,
    },
  },
  {
    group: "shipping",
    values: {
      defaultMethodId: "standard",
      flatFee: 9900,
      freeShippingThreshold: 149900,
      handlingTimeDays: 1,
      estimateBufferDays: 1,
    },
  },
  {
    group: "shippingMethods",
    values: {
      methods: [
        {
          id: "standard",
          name: "Standard Shipping",
          description: "Tracked pan-India surface & air parcel",
          minDays: 4,
          maxDays: 7,
          baseFee: 7900,
          isActive: true,
        },
        {
          id: "express",
          name: "Express Priority",
          description: "Faster air dispatch to major metros",
          minDays: 2,
          maxDays: 3,
          baseFee: 14900,
          isActive: true,
        },
      ],
    },
  },
  {
    group: "shippingZones",
    values: {
      zones: [
        {
          id: "west-zone",
          name: "West & Metro Express",
          states: ["Gujarat", "Maharashtra", "Delhi", "Karnataka", "Tamil Nadu", "Telangana"],
          pincodePrefixes: ["11", "38", "39", "40", "41", "50", "56", "60"],
          baseFee: 7000,
          freeShippingThreshold: 149900,
          minDays: 3,
          maxDays: 5,
          isServiceable: true,
        },
        {
          id: "rest-of-india",
          name: "Rest of India",
          states: [],
          pincodePrefixes: [],
          baseFee: 9900,
          freeShippingThreshold: 149900,
          minDays: 5,
          maxDays: 8,
          isServiceable: true,
        },
      ],
      couriers: [
        { name: "Delhivery", trackingUrlTemplate: "https://www.delhivery.com/track/package/{awb}" },
        { name: "Bluedart", trackingUrlTemplate: "https://www.bluedart.com/tracking/{awb}" },
        { name: "Shiprocket", trackingUrlTemplate: "https://shiprocket.co/tracking/{awb}" },
      ],
    },
  },
  {
    group: "checkout",
    values: {
      allowGuest: true,
      maxQtyPerLine: 10,
      maxLines: 20,
      reservationMinutes: 15,
      giftWrapFee: 4900,
      giftMessageMax: 250,
    },
  },
  {
    group: "notifications",
    values: {
      senderName: "Craft & Create Studio",
      senderEmail: process.env.EMAIL_FROM || "no-reply@craftandcreate.in",
      lowStockDigestEnabled: true,
      adminAlertEmail: process.env.ADMIN_ALERT_EMAIL || "",
      smsEnabled: false,
    },
  },
  {
    group: "system",
    values: {
      maintenanceMode: false,
      maintenanceMessage: "We are tidying up the studio. Back shortly!",
      seoTitleTemplate: "{{title}} | Craft & Create",
      currency: "INR",
    },
  },
  {
    group: "homepage",
    values: {
      announcement: {
        isActive: true,
        text: "Discover craft kits delivered across India",
        link: "/shop",
      },
      sections: [
        { type: "featured_products", title: "Bestselling projects for your weekend", isActive: true, order: 1 },
        { type: "category_tiles", title: "Five tactile crafts, ready to unbox", isActive: true, order: 2 },
        { type: "bestsellers", title: "Best Sellers", isActive: true, order: 3 },
        { type: "new_arrivals", title: "New Arrivals", isActive: true, order: 4 },
        { type: "promo_banner", title: "The Slow Weekend Bundle", isActive: true, order: 5 },
      ],
    },
  },
];

export async function runMigrations() {
  for (const perm of PERMISSION_CATALOG) {
    await Permission.findOneAndUpdate({ key: perm.key }, { $setOnInsert: perm }, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  }

  for (const roleDef of DEFAULT_ROLES) {
    await Role.findOneAndUpdate({ key: roleDef.key }, { $setOnInsert: roleDef }, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  }

  for (const setting of DEFAULT_SETTINGS) {
    await Setting.findOneAndUpdate(
      { group: setting.group },
      { $setOnInsert: { group: setting.group, values: setting.values, version: 1 } },
      { upsert: true, new: true }
    );
  }

  // Safely backfill legacy Product documents without touching valid INR prices
  const legacyProducts = await Product.find({
    $or: [{ status: { $exists: false } }, { reserved: { $exists: false } }],
  });
  for (const p of legacyProducts) {
    if (!p.status) p.status = p.isActive ? "published" : "draft";
    if (p.reserved === undefined) p.reserved = 0;
    if (!p.publishedAt && p.status === "published") p.publishedAt = p.createdAt || new Date();
    await p.save();
  }

  // Safely backfill legacy User status and roleId without changing existing credentials/roles
  const superRole = await Role.findOne({ key: "super_admin" });
  const storeRole = await Role.findOne({ key: "store_manager" });
  const users = await User.find({ $or: [{ status: { $exists: false } }, { roleId: null }] });
  for (const u of users) {
    if (!u.status) u.status = u.isActive === false ? "suspended" : "active";
    if (!u.roleId) {
      if (u.role === "super_admin" && superRole) u.roleId = superRole._id;
      else if (u.role === "admin" && storeRole) u.roleId = storeRole._id;
    }
    await u.save();
  }
}

const isDirectRun =
  process.argv[1] && process.argv[1].toLowerCase().endsWith("migrate.js");

if (isDirectRun) {
  connectDB()
    .then(async () => {
      await runMigrations();
      console.log("Migrations completed safely.");
      await mongoose.disconnect();
    })
    .catch((err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}
