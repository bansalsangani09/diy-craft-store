import { Router } from "express";
import {
  adjustInventory,
  getCustomer,
  getOrder,
  getOverview,
  listCustomers,
  listInventory,
  listOrders,
  listStockMovements,
  toggleCustomerBlock,
  updateOrderStatus,
} from "../controllers/admin.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate, authorizeRoles("admin", "super_admin"));

router.get("/overview", getOverview);

router.get("/orders", listOrders);
router.get("/orders/:id", getOrder);
router.patch("/orders/:id/status", updateOrderStatus);

router.get("/customers", listCustomers);
router.get("/customers/:id", getCustomer);
router.patch("/customers/:id/block", toggleCustomerBlock);

router.get("/inventory", listInventory);
router.patch("/inventory/:productId", adjustInventory);
router.get("/inventory/movements", listStockMovements);

export default router;
