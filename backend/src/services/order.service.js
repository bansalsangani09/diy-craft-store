import crypto from "node:crypto";
import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import CouponRedemption from "../models/CouponRedemption.js";
import Counter from "../models/Counter.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Refund from "../models/Refund.js";
import Shipment from "../models/Shipment.js";
import StockMovement from "../models/StockMovement.js";
import AppError from "../utils/AppError.js";
import { hashToken } from "../utils/auth.js";
import { sanitizePlainText } from "../utils/sanitize.js";
import { computeCartAndOrderPricing } from "./pricing.service.js";
import { createGatewayOrder, isRazorpayConfigured, syncPendingPayment } from "./payment.service.js";
import { dispatchNotification } from "./notification.service.js";

const RESERVATION_MINUTES = 15;

async function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const counter = await Counter.findOneAndUpdate(
    { _id: `order:${datePart}` },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return `ORD-${datePart}-${String(counter.seq).padStart(6, "0")}`;
}

function validateAddressSnapshot(addr, label) {
  const required = ["fullName", "phone", "streetLine1", "city", "state", "postalCode"];
  for (const field of required) {
    if (!addr || !addr[field] || String(addr[field]).trim().length < 2) {
      throw new AppError(`${label} ${field} is required`, 400, "VALIDATION_ERROR");
    }
  }
}

export async function getCheckoutQuote({ user = null, cartToken = null, body = {} }) {
  const cart = user?._id
    ? await Cart.findOne({ user: user._id }).populate("items.product")
    : cartToken
      ? await Cart.findOne({ cartToken }).populate("items.product")
      : null;

  if (!cart || !cart.items || cart.items.length === 0) {
    throw new AppError("Your cart is empty", 400, "VALIDATION_ERROR");
  }

  const addr = body.shippingAddress || {};
  const result = await computeCartAndOrderPricing({
    cartItems: cart.items,
    couponCode: body.couponCode !== undefined ? body.couponCode : cart.couponCode,
    shippingMethodId: body.shippingMethod || "standard",
    pincode: addr.postalCode || cart.shippingPincode || "",
    state: addr.state || "",
    stateCode: addr.stateCode || "",
    gift: body.gift || cart.gift || {},
    userId: user?._id || null,
    guestEmail: body.contact?.email || "",
    strictCoupon: Boolean(body.couponCode),
  });

  return {
    items: result.pricedItems.map((l) => ({
      productId: l.product._id,
      title: l.product.name,
      sku: l.variant?.sku || l.product.sku || "",
      variantLabel: l.variant?.value ? `${l.variant.name}: ${l.variant.value}` : "Default",
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      discount: l.discount,
      taxRate: l.gstRate,
      taxAmount: l.taxAmount,
      lineTotal: l.lineNet,
    })),
    pricing: result.pricing,
    delivery: result.shipping.method,
    coupon: result.appliedCoupon
      ? { code: result.appliedCoupon.code, discountAmount: result.pricing.discountTotal }
      : null,
  };
}

export async function createCheckoutOrder({ user = null, cartToken = null, body = {} }) {
  if (process.env.NODE_ENV !== "test" && (!isRazorpayConfigured() || !process.env.RAZORPAY_KEY_ID.startsWith("rzp_test_"))) {
    throw new AppError("Razorpay test mode is not configured",503,"PAYMENT_GATEWAY_UNCONFIGURED");
  }
  const {
    contact = {},
    shippingAddress,
    billingAddress,
    sameAsShipping = true,
    shippingMethod = "standard",
    couponCode,
    gift,
    idempotencyKey,
  } = body;

  validateAddressSnapshot(shippingAddress, "Shipping");
  const finalBilling = sameAsShipping ? shippingAddress : billingAddress;
  validateAddressSnapshot(finalBilling, "Billing");

  if (!user && (!contact.email || !contact.phone)) {
    throw new AppError("Contact email and phone are required for guest checkout", 400, "VALIDATION_ERROR");
  }

  if (idempotencyKey != null && (typeof idempotencyKey!=="string" || !idempotencyKey.trim() ||
      idempotencyKey.trim()!==idempotencyKey || idempotencyKey.length>128)) {
    throw new AppError("Invalid checkout key",400,"VALIDATION_ERROR");
  }
  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey });
    if (existing) {
      if (!user || String(existing.user)!==String(user._id) || existing.status!=="pending_payment" || existing.reservationExpiresAt <= new Date() || !existing.razorpayOrderId) {
        throw new AppError("Order already submitted",409,"ORDER_ALREADY_SUBMITTED");
      }
      const payment = { razorpayOrderId:existing.razorpayOrderId, amount:existing.pricing.grandTotal, currency:"INR", keyId:process.env.RAZORPAY_KEY_ID };
      return { order: existing, payment, guestToken: null };
    }
  }

  const cart = user?._id
    ? await Cart.findOne({ user: user._id }).populate("items.product")
    : cartToken
      ? await Cart.findOne({ cartToken }).populate("items.product")
      : null;

  if (!cart || !cart.items || cart.items.length === 0) {
    throw new AppError("Your cart is empty", 400, "VALIDATION_ERROR");
  }

  const activeCouponCode = couponCode !== undefined ? couponCode : cart.couponCode;
  const computed = await computeCartAndOrderPricing({
    cartItems: cart.items,
    couponCode: activeCouponCode,
    shippingMethodId: shippingMethod,
    pincode: shippingAddress.postalCode,
    state: shippingAddress.state,
    stateCode: shippingAddress.stateCode || "",
    gift: gift || cart.gift || {},
    userId: user?._id || null,
    guestEmail: contact.email || "",
    strictCoupon: Boolean(activeCouponCode),
  });

  if (!computed.pricedItems.length || computed.pricing.grandTotal <= 0)
    throw new AppError("No payable items",400);
  if (body.quotedTotal !== undefined && body.quotedTotal !== computed.pricing.grandTotal)
    throw new AppError("The total changed. Review your delivery quote again.",409,"QUOTE_CHANGED");

  // Atomically reserve stock for each item (prevent overselling!)
  const reservedItems = [];
  try {
    for (const line of computed.pricedItems) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: line.product._id,
          ...(line.variant && {variants: {$elemMatch: {value:line.variant.value, isActive:true, stock:line.variant.stock, reserved:{$lte:line.variant.stock-line.quantity}}}}),
          isActive: true,
          status: "published",
          $expr: { $gte: [{ $subtract: ["$stock", "$reserved"] }, line.quantity] },
        },
        { $inc: { reserved: line.quantity, ...(line.variant && {"variants.$.reserved":line.quantity}) } },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          `Insufficient stock for ${line.product.name}`,
          409,
          "INSUFFICIENT_STOCK",
          { productId: line.product._id }
        );
      }
      reservedItems.push({ line, productAfter: updated });
    }
  } catch (err) {
    await releaseAttempt();
    throw err;
  }

  async function releaseAttempt(){
    for (const {line} of reservedItems) {
      await Product.updateOne({_id:line.product._id,reserved:{$gte:line.quantity}, ...(line.variant && {"variants.value":line.variant.value})},
        {$inc:{reserved:-line.quantity,...(line.variant && {"variants.$.reserved":-line.quantity})}});
    }
  }
  const orderNumber = await generateOrderNumber().catch(async err=>{
    await releaseAttempt();
    throw err;
  });
  const reservationExpiresAt = new Date(Date.now() + RESERVATION_MINUTES * 60 * 1000);
  const rawGuestToken = !user ? crypto.randomBytes(16).toString("hex") : null;
  const customerEmail = user?.email || String(contact.email || "").toLowerCase().trim();

  const order = await Order.create({
    orderNumber,
    // Separate tabs can submit different keys for the same cart snapshot.
    checkoutRevision: [cart.id,cart.__v,cart.updatedAt?.getTime()].join(":"),
    idempotencyKey: idempotencyKey || undefined,
    user: user?._id || null,
    guest: !user
      ? {
          email: customerEmail,
          phone: shippingAddress.phone,
          tokenHash: hashToken(rawGuestToken),
        }
      : undefined,
    customer: {
      name: user?.name || shippingAddress.fullName,
      email: customerEmail,
      phone: user?.phone || shippingAddress.phone,
    },
    customerEmail,
    items: computed.pricedItems.map((l) => ({
      product: l.product._id,
      name: l.product.name,
      hsnCode: l.product.hsnCode,
      slug: l.product.slug,
      sku: l.variant?.sku || l.product.sku || "",
      variantValue: l.variant?.value || null,
      image: l.product.images?.[0] || "",
      variantLabel: l.variant?.value ? `${l.variant.name}: ${l.variant.value}` : null,
      price: l.unitPrice,
      mrp: l.mrp,
      discount: l.discount,
      taxRate: l.gstRate,
      taxAmount: l.taxAmount,
      lineTotal: l.lineNet,
      quantity: l.quantity,
    })),
    shippingAddress,
    billingAddress: finalBilling,
    shippingMethod: computed.shipping.method,
    pricing: computed.pricing,
    subtotal: computed.pricing.itemsSubtotal,
    discountAmount: computed.pricing.discountTotal,
    shippingFee: computed.pricing.shippingFee,
    totalAmount: computed.pricing.grandTotal,
    coupon: computed.appliedCoupon?._id || null,
    couponCode: computed.appliedCoupon?.code || null,
    gift: gift || cart.gift || { isGift: false },
    status: "pending_payment",
    paymentStatus: "unpaid",
    reservationExpiresAt,
    timeline: [
      {
        status: "pending_payment",
        at: new Date(),
        actorType: user ? "customer" : "guest",
        actorId: user?._id || null,
        note: "Order created; awaiting payment",
      },
    ],
    placedAt: new Date(),
  }).catch(async err=>{
    // Concurrent submissions can both reserve before the unique index selects a winner.
    // Never release stock on an ambiguous network write: the order may already exist.
    if(err.code===11000 || err.name==="ValidationError")await releaseAttempt();
    if(err.code===11000)throw new AppError("Order already submitted",409,"ORDER_ALREADY_SUBMITTED");
    throw err;
  });

  // Record inventory reservation movements
  for (const r of reservedItems) {
    await StockMovement.create({
      product: r.line.product._id,
      type: "reserve",
      delta: 0,
      reservedDelta: r.line.quantity,
      previousStock: r.productAfter.stock,
      newStock: r.productAfter.stock,
      reservedAfter: r.productAfter.reserved,
      reason: `Reserved for order ${orderNumber}`,
      refType: "order",
      refId: order._id,
      actorType: user ? "customer" : "guest",
      performedBy: user?._id || null,
    });
  }

  if (computed.appliedCoupon) {
    await CouponRedemption.create({
      couponId: computed.appliedCoupon._id,
      orderId: order._id,
      userId: user?._id || null,
      guestEmail: customerEmail,
      discountAmount: computed.pricing.discountTotal,
      status: "claimed",
    });
  }

  let payment;
  try {
    payment = await createGatewayOrder({ order });
  } catch (error) {
    // No checkout ID has been exposed to the customer. Keep their cart and
    // release this attempt so a gateway outage doesn't strand the reservation.
    await cancelCustomerOrder(order.orderNumber,{user,guestToken:rawGuestToken,reason:"Gateway unavailable"});
    await Order.updateOne({_id:order._id,status:"cancelled"},{$unset:{checkoutRevision:1,idempotencyKey:1}});
    throw error;
  }
  order.razorpayOrderId = payment.razorpayOrderId;
  await order.save();

  // Clear cart once order is created
  await Cart.updateOne({_id:cart._id,__v:cart.__v,updatedAt:cart.updatedAt},
    {$set:{items:[],couponCode:null},$inc:{__v:1}});

  return { order, payment, guestToken: rawGuestToken };
}

export async function listMyOrders(userId) {
  return Order.find({ user: userId }).sort({ createdAt: -1 }).limit(50);
}

export async function getOrderDetails(orderNumber, { user = null, guestToken = null }) {
  const order = await Order.findOne({ orderNumber: String(orderNumber).toUpperCase() });
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  const isOwner = user && order.user && order.user.toString() === user._id.toString();
  const isAdmin = user && ["admin", "super_admin"].includes(user.role);
  let isValidGuest = false;
  if (!isOwner && !isAdmin && !order.user && typeof guestToken === "string" && guestToken) {
    isValidGuest = Boolean(await Order.exists({_id:order._id,"guest.tokenHash":hashToken(guestToken)}));
  }

  if (!isOwner && !isAdmin && !isValidGuest) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  const [shipment, refunds] = await Promise.all([
    Shipment.findOne({ orderId: order._id }),
    Refund.find({ orderId: order._id }).sort({ createdAt: -1 }),
  ]);

  return { order, shipment, refunds };
}

export async function cancelCustomerOrder(orderNumber, { user = null, guestToken = null, reason = "cancelled", note = "",staff=false }) {
  const { order } = await getOrderDetails(orderNumber, { user, guestToken });
  if(!staff && order.user && String(order.user)!==String(user?._id))throw new AppError("Order not found",404);
  if(!staff && !order.user && !guestToken)throw new AppError("Order not found",404);

  if (!(staff&&order.status==="packed")&&!["pending_payment", "pending", "confirmed", "processing"].includes(order.status)) {
    throw new AppError("Order cannot be cancelled after it has been packed", 409, "ORDER_NOT_CANCELLABLE");
  }
  const claim=await Order.updateOne({_id:order._id,status:order.status,"cancellation.at":null,
    ...(order.status==="pending_payment"?{captureClaim:null}:{})},
    {$set:{"cancellation.at":new Date(),...(order.status==="pending_payment"?{captureClaim:"cancellation"}:{})}});
  if(!claim.modifiedCount)throw new AppError("Order already being processed",409);

  for (const item of order.items) {
    const incObj =
      order.status === "pending_payment"
        ? { reserved: -item.quantity }
        : { stock: item.quantity };

    if(item.variantValue) incObj[order.status==="pending_payment"?"variants.$.reserved":"variants.$.stock"] = order.status==="pending_payment"?-item.quantity:item.quantity;
    const updated = await Product.findOneAndUpdate({_id:item.product,...(item.variantValue && {"variants.value":item.variantValue})}, { $inc: incObj }, { new: true });
    if (updated) {
      await StockMovement.create({
        product: item.product,
        type: "release",
        delta: order.status === "pending_payment" ? 0 : item.quantity,
        reservedDelta: order.status === "pending_payment" ? -item.quantity : 0,
        previousStock: order.status === "pending_payment" ? updated.stock : updated.stock - item.quantity,
        newStock: updated.stock,
        reservedAfter: Math.max(0, updated.reserved),
        reason: `Order ${order.orderNumber} cancelled`,
        refType: "order",
        refId: order._id,
        actorType: "customer",
        performedBy: user?._id || null,
      });
    }
  }

  await CouponRedemption.findOneAndUpdate(
    { orderId: order._id },
    { status: "released", releasedAt: new Date() }
  );

  let refund = null;
  if (order.paymentStatus === "paid") {
    refund = await Refund.create({
      orderId: order._id,
      source: "cancellation",
      reason: "cancelled",
      description: sanitizePlainText(note || reason, 300),
      requestedBy: { type: "customer", id: user?._id || null },
      amount: order.pricing?.grandTotal ?? order.totalAmount,
      restock: false,
      status: "requested",
    });
  }

  order.status = "cancelled";
  order.cancellation = {
    by: staff?"admin":"customer",
    reason: sanitizePlainText(reason, 120),
    note: sanitizePlainText(note, 300),
    at: new Date(),
  };
  order.timeline.push({
    status: "cancelled",
    at: new Date(),
    actorType: staff?"admin":user?"customer":"guest",
    actorId: user?._id || null,
    note: reason,
  });
  await order.save();

  const email = order.customer?.email || order.customerEmail;
  if (email) {
    await dispatchNotification({
      recipientType: order.user ? "customer" : "guest",
      userId: order.user,
      email,
      channel: "email",
      template: "order_cancelled",
      subject: `Order ${order.orderNumber} cancelled`,
      body: `Your order ${order.orderNumber} has been cancelled.`,
      relatedType: "order",
      relatedId: order._id,
    });
  }

  return { order, refund };
}

export async function requestCustomerRefund(orderNumber, user, { reason, description, photos = [] }) {
  const { order } = await getOrderDetails(orderNumber, { user });
  if (order.status !== "delivered") {
    throw new AppError("Refund requests can only be submitted after delivery", 409, "CONFLICT");
  }

  const deliveredAt = order.deliveredAt || order.updatedAt;
  const windowHours = 48;
  if (Date.now() - new Date(deliveredAt).getTime() > windowHours * 3600 * 1000) {
    throw new AppError("The 48-hour refund request window has closed", 409, "REFUND_WINDOW_CLOSED");
  }

  const existing = await Refund.findOne({
    orderId: order._id,
    status: { $in: ["requested", "approved", "processing", "processed"] },
  });
  if (existing) {
    throw new AppError("A refund request already exists for this order", 409, "REFUND_ALREADY_REQUESTED");
  }

  const refund = await Refund.create({
    orderId: order._id,
    source: "customer_request",
    reason,
    description: sanitizePlainText(description, 1000),
    photos: Array.isArray(photos) ? photos.slice(0, 3) : [],
    requestedBy: { type: "customer", id: user._id },
    amount: order.pricing?.grandTotal ?? order.totalAmount,
    status: "requested",
  });

  return refund;
}

export async function guestTrackOrder({ orderNumber, contact }) {
  const order = await Order.findOne({
    orderNumber: String(orderNumber || "").trim().toUpperCase(),
  });
  const needle = String(contact || "").trim().toLowerCase();
  const matchesEmail = order?.customerEmail?.toLowerCase() === needle || order?.guest?.email?.toLowerCase() === needle;
  const matchesPhone = order?.shippingAddress?.phone === String(contact || "").trim();

  if (!order || (!matchesEmail && !matchesPhone)) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  const shipment = await Shipment.findOne({ orderId: order._id });
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    shippingMethod: order.shippingMethod,
    timeline: order.timeline,
    shipment,
    placedAt: order.placedAt || order.createdAt,
  };
}

export async function releaseExpiredReservations() {
  const expiredOrders = await Order.find({
    status: "pending_payment",
    captureClaim:null,
    reservationExpiresAt: { $lt: new Date() },
  }).limit(50);

  let released=0;
  for (const order of expiredOrders) {
    // A closed tab may have missed a valid capture. Do not release on gateway outage.
    try {
      if ((await syncPendingPayment(order, undefined, {guardRetry:true})).status !== "pending_payment") continue;
    } catch (error) {
      console.warn("Reservation awaiting gateway check", order.orderNumber, error.code);
      continue;
    }
    const claim=await Order.updateOne({_id:order._id,status:"pending_payment",captureClaim:null},
      {$set:{captureClaim:"expiry"}});
    if(!claim.modifiedCount)continue;
    for (const item of order.items) {
      const updated = await Product.findOneAndUpdate(
        {_id:item.product, ...(item.variantValue && {"variants.value":item.variantValue})},
        { $inc: { reserved: -item.quantity, ...(item.variantValue && {"variants.$.reserved":-item.quantity}) } },
        { new: true }
      );
      if (updated) {
        await StockMovement.create({
          product: item.product,
          type: "release",
          delta: 0,
          reservedDelta: -item.quantity,
          previousStock: updated.stock,
          newStock: updated.stock,
          reservedAfter: Math.max(0, updated.reserved),
          reason: `Reservation expired (${order.orderNumber})`,
          refType: "job",
          refId: order._id,
          actorType: "system",
        });
      }
    }

    await CouponRedemption.findOneAndUpdate(
      { orderId: order._id, status: "claimed" },
      { status: "released", releasedAt: new Date() }
    );

    order.status = "cancelled";
    order.cancellation = { by: "system", reason: "payment_timeout", at: new Date() };
    order.timeline.push({
      status: "cancelled",
      at: new Date(),
      actorType: "system",
      note: "Payment reservation expired (15 min)",
    });
    await order.save();
    released++;
  }
  return released;
}
