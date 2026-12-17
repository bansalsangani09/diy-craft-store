import * as cartService from "../services/cart.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function maybeSetCartCookie(res, ctx, cart) {
  if (!ctx.userId && cart?.cartToken) {
    const isProd = process.env.NODE_ENV === "production";
    res.cookie("cartToken", cart.cartToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }
}

export const getCart = asyncHandler(async (req, res) => {
  const ctx = cartService.getCartContextFromReq(req);
  const cart = await cartService.getCart(ctx);
  res.json({ success: true, data: cart });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const ctx = cartService.getCartContextFromReq(req);
  const cart = await cartService.addItemToCart(
    ctx,
    req.body.productId,
    req.body.quantity ?? 1,
    req.body.variant || null
  );
  maybeSetCartCookie(res, ctx, cart);
  res.status(201).json({ success: true, data: cart });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const ctx = cartService.getCartContextFromReq(req);
  const cart = await cartService.updateCartItemQuantity(
    ctx,
    req.params.productId,
    req.body.quantity,
    req.body.variantValue || null
  );
  res.json({ success: true, data: cart });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const ctx = cartService.getCartContextFromReq(req);
  const cart = await cartService.removeCartItem(
    ctx,
    req.params.productId,
    req.query.variantValue || null
  );
  res.json({ success: true, data: cart });
});

export const syncCart = asyncHandler(async (req, res) => {
  const { cartToken } = cartService.getCartContextFromReq({ ...req, user: null });
  const cart = await cartService.syncCartItems(req.user._id, req.body.items || [], cartToken);
  res.clearCookie("cartToken", { path: "/" });
  res.json({ success: true, data: cart });
});

export const applyCoupon = asyncHandler(async (req, res) => {
  const ctx = cartService.getCartContextFromReq(req);
  const cart = await cartService.applyCouponToCart(ctx, req.body.code);
  res.json({ success: true, data: cart });
});

export const removeCoupon = asyncHandler(async (req, res) => {
  const ctx = cartService.getCartContextFromReq(req);
  const cart = await cartService.removeCouponFromCart(ctx);
  res.json({ success: true, data: cart });
});

export const setGiftOptions = asyncHandler(async (req, res) => {
  const ctx = cartService.getCartContextFromReq(req);
  const cart = await cartService.updateGiftOptions(ctx, req.body || {});
  maybeSetCartCookie(res, ctx, cart);
  res.json({ success: true, data: cart });
});

export const clearCart = asyncHandler(async (req, res) => {
  const ctx = cartService.getCartContextFromReq(req);
  const cart = await cartService.clearCart(ctx);
  res.json({ success: true, data: cart });
});
