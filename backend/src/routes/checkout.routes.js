import { Router } from "express";
import { checkoutQuote, createCheckoutOrder } from "../controllers/order.controller.js";
import { optionalAuthenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/quote", optionalAuthenticate, checkoutQuote);
router.post("/orders", optionalAuthenticate, createCheckoutOrder);

export default router;
