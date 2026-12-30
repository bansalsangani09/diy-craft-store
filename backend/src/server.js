
import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import { releaseExpiredReservations } from "./services/order.service.js";
import { refreshPendingPayments, refreshPendingRefunds } from "./services/payment.service.js";
import Role from "./models/Role.js";
import Permission from "./models/Permission.js";
import { DEFAULT_ROLES, PERMISSION_CATALOG } from "./utils/constants.js";

const PORT = process.env.PORT || 5000;

try {
  await connectDB();
  const contentManager = DEFAULT_ROLES.find(({ key }) => key === "content_manager");
  await Role.updateOne({ key: contentManager.key }, { $setOnInsert: contentManager }, { upsert: true });
  const cmsPermissions = PERMISSION_CATALOG.filter(({ module }) => ["career", "media", "enquiry"].includes(module));
  await Permission.bulkWrite(cmsPermissions.map((permission) => ({
      updateOne: { filter: { key: permission.key }, update: { $setOnInsert: permission }, upsert: true },
  })));
  // Extend only the original, unmodified Store Manager role. Preserve custom role assignments.
  const additions = cmsPermissions.map(({ key }) => key);
  const storeManager = DEFAULT_ROLES.find(({ key }) => key === "store_manager");
  const originalKeys = storeManager.permissionKeys.filter((key) => !additions.includes(key));
  await Role.updateOne(
    { key: storeManager.key, isSystem: true, permissionKeys: { $all: originalKeys, $size: originalKeys.length } },
    { $addToSet: { permissionKeys: { $each: additions } } },
  );
  app.listen(PORT, () => console.log(`API running on ${PORT}`));

  async function pollRefunds(){
    try{
      const failures=await refreshPendingRefunds();
      if(failures)console.warn("Refund checks needing retry:",failures);
    }catch{console.error("Refund synchronization unavailable")}
    finally{setTimeout(pollRefunds,300000).unref()}
  }
  void pollRefunds();
  async function pollPayments(){
    try { await refreshPendingPayments(); }
    catch { console.error("Payment synchronization unavailable"); }
    finally { setTimeout(pollPayments,60000).unref(); }
  }
  void pollPayments();

  // PRD 7.3.2 / FR-INV-008: release expired unpaid reservations every 60 seconds
  setInterval(() => {
    releaseExpiredReservations().catch((err) =>
      console.error("Reservation expiry job error:", err.message)
    );
  }, 60 * 1000).unref();
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}
