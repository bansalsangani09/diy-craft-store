import { Router } from "express";
import { razorpayWebhook, verifyPayment } from "../controllers/order.controller.js";
import { optionalAuthenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/verify", optionalAuthenticate, verifyPayment);
router.post("/razorpay/webhook", razorpayWebhook);

export default router;
