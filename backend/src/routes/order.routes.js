import { Router } from "express";
import { createOrder, getMyOrder, listMyOrders } from "../controllers/order.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.post("/", createOrder);
router.get("/my", listMyOrders);
router.get("/:orderNumber", getMyOrder);

export default router;
