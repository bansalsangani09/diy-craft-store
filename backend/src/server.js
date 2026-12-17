
import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import { releaseExpiredReservations } from "./services/order.service.js";
import { refreshPendingPayments, refreshPendingRefunds } from "./services/payment.service.js";

const PORT = process.env.PORT || 5000;

try {
  await connectDB();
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
