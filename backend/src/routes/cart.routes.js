import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { addItemToCart, generateGuestCartToken } from "../services/cart.service.js";
import {
  addCartItem,
  applyCoupon,
  clearCart,
  getCart,
  removeCartItem,
  removeCoupon,
  setGiftOptions,
  syncCart,
  updateCartItem,
} from "../controllers/cart.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  validateAddCartItem,
  validateUpdateCartQuantity,
} from "../validators/cart.validator.js";

const router = Router();

router.get("/", optionalAuthenticate, getCart);
router.put("/guest", optionalAuthenticate, asyncHandler(async (req,res)=>{
  const items=req.body.items;
  if(req.user || !Array.isArray(items) || !items.length || items.length>20 ||
    items.some(i=>!i || !Number.isInteger(i.quantity) || i.quantity<1 || i.quantity>10)){
    return res.status(400).json({success:false,message:"Invalid guest cart"});
  }
  const cartToken=generateGuestCartToken();
  for(const i of items) await addItemToCart({cartToken},i.productId,i.quantity,i.variant);
  const secure=process.env.NODE_ENV==="production";
  res.cookie("cartToken",cartToken,{httpOnly:true,secure,sameSite:secure?"none":"lax",maxAge:1800000,path:"/"});
  res.json({success:true});
}));
router.post("/sync", authenticate, syncCart);
router.post("/merge", authenticate, syncCart);
router.post("/coupon", optionalAuthenticate, applyCoupon);
router.delete("/coupon", optionalAuthenticate, removeCoupon);
router.put("/gift-options", optionalAuthenticate, setGiftOptions);
router.post("/items", optionalAuthenticate, validateBody(validateAddCartItem), addCartItem);
router.patch("/items/:productId", optionalAuthenticate, validateBody(validateUpdateCartQuantity), updateCartItem);
router.delete("/items/:productId", optionalAuthenticate, removeCartItem);
router.delete("/", optionalAuthenticate, clearCart);

export default router;
