import { Router } from "express";
import {
  addCartItem,
  applyCoupon,
  clearCart,
  getCart,
  removeCartItem,
  removeCoupon,
  syncCart,
  updateCartItem,
} from "../controllers/cart.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  validateAddCartItem,
  validateUpdateCartQuantity,
} from "../validators/cart.validator.js";

const router = Router();

router.use(authenticate);

router.get("/", getCart);
router.post("/sync", syncCart);
router.post("/coupon", applyCoupon);
router.delete("/coupon", removeCoupon);
router.post("/items", validateBody(validateAddCartItem), addCartItem);
router.patch("/items/:productId", validateBody(validateUpdateCartQuantity), updateCartItem);
router.delete("/items/:productId", removeCartItem);
router.delete("/", clearCart);

export default router;
