import { catalogVariant } from "./pricing.service.js";
import crypto from "node:crypto";
import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";
import { parseCookies } from "../utils/auth.js";
import { sanitizePlainText } from "../utils/sanitize.js";
import { computeCartAndOrderPricing } from "./pricing.service.js";

const MAX_LINES_PER_CART = 20;
const MAX_QTY_PER_LINE = 10;
const GUEST_CART_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function getVariantKey(variant) {
  if (!variant || !variant.value) return "default";
  return `${variant.name || "Option"}:${variant.value}`;
}

export function getCartContextFromReq(req) {
  if (req.user?._id) {
    return { userId: req.user._id, cartToken: null };
  }
  const cookies = parseCookies(req.headers.cookie);
  return { userId: null, cartToken: cookies.cartToken || null };
}

export function generateGuestCartToken() {
  return `ct_${crypto.randomBytes(16).toString("hex")}`;
}

async function findOrCreateCart({ userId, cartToken }) {
  if (userId) {
    let cart = await Cart.findOne({ user: userId }).populate("items.product");
    if (!cart) cart = new Cart({ user: userId, items: [] });
    return cart;
  }
  if (cartToken) {
    let cart = await Cart.findOne({ cartToken }).populate("items.product");
    if (cart) return cart;
  }
  const newToken = cartToken || generateGuestCartToken();
  return new Cart({
    cartToken: newToken,
    items: [],
    expiresAt: new Date(Date.now() + GUEST_CART_TTL_MS),
  });
}

async function formatCart(cart) {
  if (!cart) {
    return {
      items: [],
      itemCount: 0,
      subtotal: 0,
      discountAmount: 0,
      couponCode: null,
      gift: { isGift: false, message: "", giftWrap: false, hidePrices: true, recipientName: "" },
      shippingPincode: "",
      shippingEstimate: {
        shippingFee: 0,
        freeShippingThreshold: 149900,
        remainingForFreeShipping: 149900,
      },
      pricing: {
        itemsSubtotal: 0,
        discountTotal: 0,
        shippingFee: 0,
        giftWrapFee: 0,
        taxTotal: 0,
        taxBreakup: { cgst: 0, sgst: 0, igst: 0 },
        grandTotal: 0,
        taxInclusive: true,
      },
      total: 0,
      warnings: [],
    };
  }

  const warnings = [];
  const validEntries = [];
  for (const item of cart.items || []) {
    const p = item.product;
    if (!p || !p.isActive || p.status === "archived") {
      warnings.push({ type: "UNAVAILABLE", message: "An item in your cart is no longer available." });
      continue;
    }
    const available = Math.max(0, (p.stock || 0) - (p.reserved || 0));
    if (available === 0 && !p.allowBackorder) {
      warnings.push({ type: "OUT_OF_STOCK", productId: p._id, message: `${p.name} is out of stock.` });
    } else if (item.quantity > available && !p.allowBackorder) {
      warnings.push({
        type: "LOW_STOCK",
        productId: p._id,
        available,
        message: `Only ${available} unit(s) available for ${p.name}.`,
      });
    }
    validEntries.push(item);
  }

  const computed = await computeCartAndOrderPricing({
    cartItems: validEntries,
    couponCode: cart.couponCode,
    pincode: cart.shippingPincode || "",
    gift: cart.gift || {},
    userId: cart.user || null,
    strictCoupon: false,
  });

  if (cart.couponCode && !computed.appliedCoupon) {
    cart.couponCode = null;
    await cart.save();
  }

  const items = computed.pricedItems.map((line) => {
    const available = Math.max(0, (line.product.stock || 0) - (line.product.reserved || 0));
    return {
      product: {
        id: line.product._id,
        name: line.product.name,
        slug: line.product.slug,
        price: line.unitPrice,
        basePrice: line.product.price,
        mrp: line.mrp,
        images: line.product.images,
        categoryLabel: line.product.categoryLabel,
        stock: available,
      },
      variant: line.variant?.value ? line.variant : null,
      quantity: line.quantity,
      available,
      lineTotal: line.lineSubtotal,
    };
  });

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    cartToken: cart.cartToken || null,
    items,
    itemCount,
    subtotal: computed.pricing.itemsSubtotal,
    discountAmount: computed.pricing.discountTotal,
    couponCode: computed.appliedCoupon?.code || null,
    gift: cart.gift || { isGift: false, message: "", giftWrap: false, hidePrices: true, recipientName: "" },
    shippingPincode: cart.shippingPincode || "",
    shippingEstimate: computed.shipping,
    pricing: computed.pricing,
    total: computed.pricing.grandTotal,
    warnings,
  };
}

export async function getCart(ctx) {
  const cart = ctx.userId
    ? await Cart.findOne({ user: ctx.userId }).populate("items.product")
    : ctx.cartToken
      ? await Cart.findOne({ cartToken: ctx.cartToken }).populate("items.product")
      : null;
  return formatCart(cart);
}

export async function addItemToCart(ctx, productId, quantity = 1, variant = null) {
  const product = await Product.findOne({ _id: productId, isActive: true, status: "published" });
  if (!product) {
    throw new AppError("Product not found", 404, "NOT_FOUND");
  }

  const available = Math.max(0, (product.stock || 0) - (product.reserved || 0));
  if (available < quantity && !product.allowBackorder) {
    throw new AppError(
      `Only ${available} unit(s) available for ${product.name}`,
      409,
      "INSUFFICIENT_STOCK",
      { available }
    );
  }

  const cart = await findOrCreateCart(ctx);
  variant = catalogVariant(product, variant);
  const targetKey = getVariantKey(variant);
  const existingItem = cart.items.find(
    (item) =>
      String(item.product._id || item.product) === String(productId) &&
      getVariantKey(item.variant) === targetKey
  );

  if (existingItem) {
    const nextQty = Math.min(MAX_QTY_PER_LINE, existingItem.quantity + quantity);
    if (nextQty > available && !product.allowBackorder) {
      throw new AppError(
        `Only ${available} unit(s) available for ${product.name}`,
        409,
        "INSUFFICIENT_STOCK",
        { available }
      );
    }
    existingItem.quantity = nextQty;
  } else {
    if (cart.items.length >= MAX_LINES_PER_CART) {
      throw new AppError("Cart cannot exceed 20 distinct items", 400, "VALIDATION_ERROR");
    }
    cart.items.push({
      product: product._id,
      quantity: Math.min(MAX_QTY_PER_LINE, quantity),
      variant: variant?.value ? variant : null,
      addedAt: new Date(),
    });
  }

  cart.lastActivityAt = new Date();
  if (!cart.user) cart.expiresAt = new Date(Date.now() + GUEST_CART_TTL_MS);
  await cart.save();
  await cart.populate("items.product");
  return formatCart(cart);
}

export async function updateCartItemQuantity(ctx, productId, quantity, variantValue = null) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400, "VALIDATION_ERROR");
  }
  const cart = ctx.userId
    ? await Cart.findOne({ user: ctx.userId })
    : ctx.cartToken
      ? await Cart.findOne({ cartToken: ctx.cartToken })
      : null;

  if (!cart) throw new AppError("Cart not found", 404, "NOT_FOUND");

  const matchesItem = (item) =>
    item.product.toString() === productId && (!variantValue || item.variant?.value === variantValue);

  if (quantity === 0) {
    cart.items = cart.items.filter((item) => !matchesItem(item));
  } else {
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) throw new AppError("Product not found", 404, "NOT_FOUND");
    const available = Math.max(0, (product.stock || 0) - (product.reserved || 0));
    if (quantity > available && !product.allowBackorder) {
      throw new AppError(`Only ${available} unit(s) available`, 409, "INSUFFICIENT_STOCK", { available });
    }
    const targetItem = cart.items.find(matchesItem);
    if (!targetItem) throw new AppError("Item not found in cart", 404, "NOT_FOUND");
    targetItem.quantity = Math.min(MAX_QTY_PER_LINE, quantity);
  }

  cart.lastActivityAt = new Date();
  await cart.save();
  await cart.populate("items.product");
  return formatCart(cart);
}

export async function removeCartItem(ctx, productId, variantValue = null) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400, "VALIDATION_ERROR");
  }
  const cart = ctx.userId
    ? await Cart.findOne({ user: ctx.userId })
    : ctx.cartToken
      ? await Cart.findOne({ cartToken: ctx.cartToken })
      : null;

  if (!cart) return formatCart(null);

  cart.items = cart.items.filter(
    (item) =>
      !(item.product.toString() === productId && (!variantValue || item.variant?.value === variantValue))
  );
  cart.lastActivityAt = new Date();
  await cart.save();
  await cart.populate("items.product");
  return formatCart(cart);
}

export async function syncCartItems(userId, guestItems = [], guestCartToken = null) {
  if (guestCartToken) {
    const guestCart = await Cart.findOne({ cartToken: guestCartToken });
    if (guestCart && guestCart.items.length > 0) {
      for (const item of guestCart.items) {
        try {
          await addItemToCart({ userId }, item.product.toString(), item.quantity, item.variant);
        } catch {
          // Skip unavailable items
        }
      }
      await guestCart.deleteOne();
    }
  }

  if (Array.isArray(guestItems) && guestItems.length > 0) {
    for (const entry of guestItems) {
      if (!entry?.productId || !mongoose.isValidObjectId(entry.productId)) continue;
      try {
        await addItemToCart(
          { userId },
          entry.productId,
          Math.max(1, Number(entry.quantity) || 1),
          entry.variant || null
        );
      } catch {
        // Skip unavailable guest items
      }
    }
  }

  return getCart({ userId });
}

export async function applyCouponToCart(ctx, code) {
  const cart = ctx.userId
    ? await Cart.findOne({ user: ctx.userId }).populate("items.product")
    : ctx.cartToken
      ? await Cart.findOne({ cartToken: ctx.cartToken }).populate("items.product")
      : null;

  if (!cart || cart.items.length === 0) {
    throw new AppError("Add items to your cart before applying a coupon", 400, "VALIDATION_ERROR");
  }

  await computeCartAndOrderPricing({
    cartItems: cart.items,
    couponCode: code,
    pincode: cart.shippingPincode || "",
    gift: cart.gift || {},
    userId: ctx.userId || null,
    strictCoupon: true,
  });

  cart.couponCode = String(code).trim().toUpperCase();
  await cart.save();
  return formatCart(cart);
}

export async function removeCouponFromCart(ctx) {
  const cart = ctx.userId
    ? await Cart.findOne({ user: ctx.userId }).populate("items.product")
    : ctx.cartToken
      ? await Cart.findOne({ cartToken: ctx.cartToken }).populate("items.product")
      : null;

  if (!cart) return formatCart(null);
  cart.couponCode = null;
  await cart.save();
  return formatCart(cart);
}

export async function updateGiftOptions(ctx, { isGift, message, giftWrap, hidePrices, recipientName }) {
  const cart = await findOrCreateCart(ctx);
  if (!isGift) {
    cart.gift = { isGift: false, message: "", giftWrap: false, hidePrices: true, recipientName: "" };
  } else {
    const cleanMsg = sanitizePlainText(message || "", 300);
    if (cleanMsg.length > 250) {
      throw new AppError("Gift message must be 250 characters or less", 422, "GIFT_MESSAGE_TOO_LONG");
    }
    cart.gift = {
      isGift: true,
      message: cleanMsg,
      giftWrap: Boolean(giftWrap),
      hidePrices: hidePrices !== false,
      recipientName: sanitizePlainText(recipientName || "", 80),
    };
  }
  await cart.save();
  await cart.populate("items.product");
  return formatCart(cart);
}

export async function clearCart(ctx) {
  if (ctx.userId) {
    await Cart.findOneAndUpdate({ user: ctx.userId }, { items: [], couponCode: null });
  } else if (ctx.cartToken) {
    await Cart.findOneAndUpdate({ cartToken: ctx.cartToken }, { items: [], couponCode: null });
  }
  return formatCart(null);
}
