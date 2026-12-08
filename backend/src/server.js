import dns from "dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);

import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
const PORT = process.env.PORT || 5000;
try {
  await connectDB();
  app.listen(PORT, () => console.log(`API running on ${PORT}`));
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}
