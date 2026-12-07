import crypto from "node:crypto";
import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Coupon from "../models/Coupon.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import AppError from "../utils/AppError.js";
import { validateCouponForSubtotal } from "./coupon.service.js";
import { calculateShipping } from "./shipping.service.js";

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `CC-${datePart}-${randPart}`;
}

function validateAddressSnapshot(addr, label) {
  const required = ["fullName", "phone", "streetLine1", "city", "state", "postalCode"];
  for (const field of required) {
    if (!addr || !addr[field] || String(addr[field]).trim().length < 2) {
      throw new AppError(`${label} ${field} is required`, 400);
    }
  }
}

async function executeOrderPlacement(
  { user, shippingAddress, billingAddress, shippingMethodId, couponCode, idempotencyKey },
  session = null
) {
  const cartQuery = Cart.findOne({ user: user._id }).populate("items.product");
  if (session) cartQuery.session(session);
  const cart = await cartQuery;

  if (!cart || !cart.items || cart.items.length === 0) {
    throw new AppError("Your cart is empty", 400);
  }

  const orderItems = [];
  let subtotal = 0;

  for (const item of cart.items) {
    const product = item.product;
    if (!product || !product.isActive) {
      throw new AppError("One or more items in your cart are no longer available", 400);
    }

    const updatedProduct = await Product.findOneAndUpdate(
      { _id: product._id, stock: { $gte: item.quantity }, isActive: true },
      { $inc: { stock: -item.quantity } },
      { new: true, ...(session ? { session } : {}) }
    );

    if (!updatedProduct) {
      throw new AppError(`Insufficient stock for ${product.name}`, 400);
    }

    const previousStock = updatedProduct.stock + item.quantity;
    await StockMovement.create(
      [
        {
          product: product._id,
          delta: -item.quantity,
          previousStock,
          newStock: updatedProduct.stock,
          reason: "order",
          note: "Order placement",
          performedBy: user._id,
        },
      ],
      session ? { session } : undefined
    );

    const priceDelta = Number(item.variant?.priceDelta || 0);
    const unitPrice = Math.max(0, product.price + priceDelta);
    subtotal += unitPrice * item.quantity;

    orderItems.push({
      product: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images?.[0] || "",
      variantLabel: item.variant?.value ? `${item.variant.name}: ${item.variant.value}` : null,
      price: unitPrice,
      quantity: item.quantity,
    });
  }

  let discountAmount = 0;
  let couponDoc = null;
  const activeCouponCode = couponCode || cart.couponCode;

  if (activeCouponCode) {
    const validated = await validateCouponForSubtotal(activeCouponCode, subtotal);
    couponDoc = validated.coupon;
    discountAmount = validated.discountAmount;

    await Coupon.findByIdAndUpdate(
      couponDoc._id,
      { $inc: { usedCount: 1 } },
      session ? { session } : undefined
    );
  }

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shipping = calculateShipping(shippingMethodId || "standard", discountedSubtotal);
  const totalAmount = discountedSubtotal + shipping.shippingFee;

  const [createdOrder] = await Order.create(
    [
      {
        orderNumber: generateOrderNumber(),
        idempotencyKey: idempotencyKey || undefined,
        user: user._id,
        customerEmail: user.email,
        items: orderItems,
        shippingAddress,
        billingAddress,
        shippingMethod: shipping.method,
        subtotal,
        discountAmount,
        shippingFee: shipping.shippingFee,
        totalAmount,
        coupon: couponDoc?._id || null,
        couponCode: couponDoc?.code || null,
        status: "pending",
        paymentStatus: "unpaid",
      },
    ],
    session ? { session } : undefined
  );

  await Cart.findOneAndUpdate(
    { user: user._id },
    { items: [], couponCode: null },
    session ? { session } : undefined
  );

  return createdOrder;
}

export async function placeOrder(user, payload) {
  const {
    shippingAddress,
    billingAddress,
    sameAsShipping = true,
    shippingMethod = "standard",
    couponCode,
    idempotencyKey,
  } = payload;

  validateAddressSnapshot(shippingAddress, "Shipping");
  const finalBilling = sameAsShipping ? shippingAddress : billingAddress;
  validateAddressSnapshot(finalBilling, "Billing");

  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey, user: user._id });
    if (existing) {
      return existing;
    }
  }

  const session = await mongoose.startSession();
  try {
    let createdOrder;
    await session.withTransaction(async () => {
      createdOrder = await executeOrderPlacement(
        {
          user,
          shippingAddress,
          billingAddress: finalBilling,
          shippingMethodId: shippingMethod,
          couponCode,
          idempotencyKey,
        },
        session
      );
    });
    return createdOrder;
  } catch (error) {
    const isStandaloneError =
      error?.code === 20 ||
      String(error?.message || "").includes("Transaction numbers are only allowed");

    if (isStandaloneError) {
      return executeOrderPlacement(
        {
          user,
          shippingAddress,
          billingAddress: finalBilling,
          shippingMethodId: shippingMethod,
          couponCode,
          idempotencyKey,
        },
        null
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export async function listMyOrders(userId) {
  return Order.find({ user: userId }).sort({ createdAt: -1 }).limit(30);
}

export async function getMyOrderByNumber(userId, orderNumber) {
  const order = await Order.findOne({
    user: userId,
    orderNumber: String(orderNumber).toUpperCase(),
  });
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  return order;
}
