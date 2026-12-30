import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Role from "../models/Role.js";
import { hashPassword } from "./auth.js";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
      args[key] = val;
    }
  }
  return args;
}

async function provisionAdmin() {
  const args = parseArgs(process.argv.slice(2));
  const email = (args.email || process.env.PROVISION_ADMIN_EMAIL || "").toLowerCase().trim();
  const password = args.password || process.env.PROVISION_ADMIN_PASSWORD || "";
  const name = (args.name || process.env.PROVISION_ADMIN_NAME || "Studio Admin").trim();
  const role = args.role || "admin";

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new Error("Provide a valid --email or PROVISION_ADMIN_EMAIL");
  }
  if (!["admin", "content_manager"].includes(role)) {
    throw new Error("--role must be 'admin' or 'content_manager'");
  }

  await connectDB();

  const existing = await User.findOne({ email });
  const roleKey = role === "content_manager" ? "content_manager" : "store_manager";
  const roleDoc = await Role.findOne({ key: roleKey });

  if (existing) {
    if (existing.role !== role && (role === "content_manager" || existing.role === "super_admin" || existing.role === "content_manager")) {
      throw new Error("Use a separate account; provisioning will not change this account's role");
    }
    existing.role = role;
    existing.status = "active";
    existing.isActive = true;
    existing.refreshTokens = [];
    if (roleDoc) existing.roleId = roleDoc._id;
    if (password) {
      if (password.length < 12) {
        throw new Error("Admin password must be at least 12 characters");
      }
      existing.password = await hashPassword(password);
    }
    await existing.save();
    console.log(`Updated existing account ${email} to role '${role}'.`);
  } else {
    if (!password || password.length < 12) {
      throw new Error(
        "Creating a new admin requires --password (or PROVISION_ADMIN_PASSWORD) >= 12 chars"
      );
    }
    const passwordHash = await hashPassword(password);
    await User.create({
      name,
      email,
      password: passwordHash,
      role,
      roleId: roleDoc?._id || null,
      status: "active",
      isActive: true,

    });
    console.log(`Provisioned new '${role}' account for ${email}.`);
  }

  await mongoose.disconnect();
}

provisionAdmin().catch((err) => {
  console.error("Admin provisioning failed:", err.message);
  process.exit(1);
});
