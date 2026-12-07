import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";
import { validateCouponForSubtotal } from "./coupon.service.js";
import { calculateShipping } from "./shipping.service.js";

function getVariantKey(variant) {
  if (!variant || !variant.value) return "default";
  return `${variant.name || "Option"}:${variant.value}`;
}

async function formatCart(cart) {
  const items = (cart?.items || [])
    .filter((item) => item.product && item.product.isActive)
    .map((item) => {
      const priceDelta = Number(item.variant?.priceDelta || 0);
      const unitPrice = Math.max(0, item.product.price + priceDelta);
      const lineTotal = unitPrice * item.quantity;
      return {
        product: {
          id: item.product._id,
          name: item.product.name,
          slug: item.product.slug,
          price: unitPrice,
          basePrice: item.product.price,
          images: item.product.images,
          categoryLabel: item.product.categoryLabel,
          stock: item.product.stock,
        },
        variant: item.variant?.value ? item.variant : null,
        quantity: item.quantity,
        lineTotal,
      };
    });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  let discountAmount = 0;
  let couponCode = cart?.couponCode || null;

  if (couponCode && subtotal > 0) {
    try {
      const { discountAmount: d } = await validateCouponForSubtotal(couponCode, subtotal);
      discountAmount = d;
    } catch {
      couponCode = null;
      if (cart) {
        cart.couponCode = null;
        await cart.save();
      }
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingEstimate = calculateShipping("standard", discountedSubtotal);
  const total = discountedSubtotal + (items.length > 0 ? shippingEstimate.shippingFee : 0);

  return {
    items,
    itemCount,
    subtotal,
    discountAmount,
    couponCode,
    shippingEstimate,
    total,
  };
}

export async function getCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  return formatCart(cart);
}

export async function addItemToCart(userId, productId, quantity = 1, variant = null) {
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  if (product.stock < quantity) {
    throw new AppError("Requested quantity exceeds available stock", 400);
  }

  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  const targetKey = getVariantKey(variant);
  const existingItem = cart.items.find(
    (item) => item.product.toString() === productId && getVariantKey(item.variant) === targetKey
  );

  if (existingItem) {
    const nextQty = existingItem.quantity + quantity;
    if (nextQty > product.stock) {
      throw new AppError("Requested quantity exceeds available stock", 400);
    }
    existingItem.quantity = nextQty;
  } else {
    cart.items.push({
      product: product._id,
      quantity,
      variant: variant?.value ? variant : null,
    });
  }

  await cart.save();
  await cart.populate("items.product");
  return formatCart(cart);
}

export async function updateCartItemQuantity(userId, productId, quantity, variantValue = null) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400);
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new AppError("Cart not found", 404);
  }

  const matchesItem = (item) =>
    item.product.toString() === productId &&
    (!variantValue || item.variant?.value === variantValue);

  if (quantity === 0) {
    cart.items = cart.items.filter((item) => !matchesItem(item));
  } else {
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      throw new AppError("Product not found", 404);
    }
    if (quantity > product.stock) {
      throw new AppError("Requested quantity exceeds available stock", 400);
    }
    const targetItem = cart.items.find(matchesItem);
    if (!targetItem) {
      throw new AppError("Item not found in cart", 404);
    }
    targetItem.quantity = quantity;
  }

  await cart.save();
  await cart.populate("items.product");
  return formatCart(cart);
}

export async function removeCartItem(userId, productId, variantValue = null) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400);
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    return formatCart(null);
  }

  cart.items = cart.items.filter(
    (item) =>
      !(
        item.product.toString() === productId &&
        (!variantValue || item.variant?.value === variantValue)
      )
  );
  await cart.save();
  await cart.populate("items.product");
  return formatCart(cart);
}

export async function syncCartItems(userId, guestItems = []) {
  if (!Array.isArray(guestItems) || guestItems.length === 0) {
    return getCart(userId);
  }

  for (const entry of guestItems) {
    if (!entry?.productId || !mongoose.isValidObjectId(entry.productId)) continue;
    try {
      await addItemToCart(
        userId,
        entry.productId,
        Math.max(1, Number(entry.quantity) || 1),
        entry.variant || null
      );
    } catch {
      // Skip out-of-stock or unavailable guest items gracefully during sync
    }
  }

  return getCart(userId);
}

export async function applyCouponToCart(userId, code) {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  if (!cart || cart.items.length === 0) {
    throw new AppError("Add items to your cart before applying a coupon", 400);
  }

  const current = await formatCart(cart);
  await validateCouponForSubtotal(code, current.subtotal);

  cart.couponCode = code.trim().toUpperCase();
  await cart.save();
  return formatCart(cart);
}

export async function removeCouponFromCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate("items.product");
  if (!cart) return formatCart(null);
  cart.couponCode = null;
  await cart.save();
  return formatCart(cart);
}

export async function clearCart(userId) {
  await Cart.findOneAndUpdate({ user: userId }, { items: [], couponCode: null });
  return formatCart(null);
}
