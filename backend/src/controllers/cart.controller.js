import * as cartService from "../services/cart.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  res.json({ success: true, data: cart });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addItemToCart(
    req.user._id,
    req.body.productId,
    req.body.quantity ?? 1,
    req.body.variant || null
  );
  res.status(201).json({ success: true, data: cart });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateCartItemQuantity(
    req.user._id,
    req.params.productId,
    req.body.quantity,
    req.body.variantValue || null
  );
  res.json({ success: true, data: cart });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCartItem(
    req.user._id,
    req.params.productId,
    req.query.variantValue || null
  );
  res.json({ success: true, data: cart });
});

export const syncCart = asyncHandler(async (req, res) => {
  const cart = await cartService.syncCartItems(req.user._id, req.body.items || []);
  res.json({ success: true, data: cart });
});

export const applyCoupon = asyncHandler(async (req, res) => {
  const cart = await cartService.applyCouponToCart(req.user._id, req.body.code);
  res.json({ success: true, data: cart });
});

export const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCouponFromCart(req.user._id);
  res.json({ success: true, data: cart });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await cartService.clearCart(req.user._id);
  res.json({ success: true, data: cart });
});
