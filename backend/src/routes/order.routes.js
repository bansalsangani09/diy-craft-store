import { Router } from "express";
import {
  cancelOrder,
  createOrder,
  getInvoice,
  getMyOrder,
  getPaymentStatus,
  getTracking,
  guestTrack,
  listMyOrders,
  requestRefund,
} from "../controllers/order.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { createRateLimiter } from "../middleware/rateLimit.middleware.js";

const router = Router();

const guestTrackLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10 });

// Status sync is authenticated by order ownership or the guest token, not
// the public tracking lookup. Do not consume its ten-attempt allowance.
const syncLimiter = createRateLimiter({
  windowMs: 60000, max: 12,
  keyGenerator: req => req.ip + ":" + req.params.orderNumber,
});

router.post("/", optionalAuthenticate, createOrder);
router.post("/track", guestTrackLimiter, guestTrack);
router.get("/my", authenticate, listMyOrders);
router.get("/", authenticate, listMyOrders);
router.get("/:orderNumber", optionalAuthenticate, getMyOrder);
router.post("/:orderNumber/payment-status", syncLimiter, optionalAuthenticate, getPaymentStatus);
router.get("/:orderNumber/payment-status", optionalAuthenticate, getPaymentStatus);
router.get("/:orderNumber/tracking", optionalAuthenticate, getTracking);
router.get("/:orderNumber/invoice", optionalAuthenticate, getInvoice);
router.post("/:orderNumber/cancel", optionalAuthenticate, cancelOrder);
router.post("/:orderNumber/refund-requests", authenticate, requestRefund);

export default router;
