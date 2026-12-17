import * as orderService from "../services/order.service.js";
import * as paymentService from "../services/payment.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parseCookies } from "../utils/auth.js";

function getTokenCtx(req) {
  const cookies = parseCookies(req.headers.cookie);
  return {
    user: req.user || null,
    cartToken: cookies.cartToken || null,
    guestToken: req.headers["x-guest-token"] || req.query.guestToken || null,
  };
}

export const checkoutQuote = asyncHandler(async (req, res) => {
  const { user, cartToken } = getTokenCtx(req);
  const data = await orderService.getCheckoutQuote({ user, cartToken, body: req.body });
  res.json({ success: true, data });
});

export const createCheckoutOrder = asyncHandler(async (req, res) => {
  const { user, cartToken } = getTokenCtx(req);
  const data = await orderService.createCheckoutOrder({ user, cartToken, body: req.body });
  data.order = data.order.toObject();
  if (data.order.guest) delete data.order.guest.tokenHash;
  res.clearCookie("cartToken", { path: "/" });
  res.status(201).json({ success: true, data });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const result = await paymentService.verifyClientPayment(req.body);
  res.json({
    success: true,
    data: {
      orderNumber: result.order.orderNumber,
      status: result.order.status,
      paymentStatus: result.order.paymentStatus,
      invoice: result.order.invoice,
    },
  });
});

export const razorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers["x-razorpay-signature"];
  const eventId = req.headers["x-razorpay-event-id"];
  const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body));
  const result = await paymentService.processRazorpayWebhook({
    rawBody,
    signature,
    eventId,
    parsedBody: req.body,
  });
  res.json(result);
});

export const getPaymentStatus = asyncHandler(async (req, res) => {
  const { user, guestToken } = getTokenCtx(req);
  const details = await orderService.getOrderDetails(req.params.orderNumber, { user, guestToken });
  const order = req.method === "POST" ? await paymentService.syncPendingPayment(details.order, undefined, {guardRetry:true}) : details.order;
  res.json({
    success: true,
    data: {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      retry: order.status==="pending_payment" && order.reservationExpiresAt>new Date() &&
        order.razorpayOrderId && process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_")
        ? {keyId:process.env.RAZORPAY_KEY_ID,razorpayOrderId:order.razorpayOrderId,amount:order.pricing.grandTotal}
        : null,
    },
  });
});

export const createOrder = createCheckoutOrder;

export const listMyOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.listMyOrders(req.user._id);
  res.json({ success: true, data: orders });
});

export const getMyOrder = asyncHandler(async (req, res) => {
  const { user, guestToken } = getTokenCtx(req);
  const data = await orderService.getOrderDetails(req.params.orderNumber, { user, guestToken });
  res.json({ success: true, data });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const { user, guestToken } = getTokenCtx(req);
  const data = await orderService.cancelCustomerOrder(req.params.orderNumber, {
    user,
    guestToken,
    reason: req.body.reason,
    note: req.body.note,
  });
  res.json({ success: true, data });
});

export const requestRefund = asyncHandler(async (req, res) => {
  const refund = await orderService.requestCustomerRefund(
    req.params.orderNumber,
    req.user,
    req.body
  );
  res.status(201).json({ success: true, data: refund });
});

export const getTracking = asyncHandler(async (req, res) => {
  const { user, guestToken } = getTokenCtx(req);
  const data = await orderService.getOrderDetails(req.params.orderNumber, { user, guestToken });
  res.json({
    success: true,
    data: {
      orderNumber: data.order.orderNumber,
      status: data.order.status,
      timeline: data.order.timeline,
      shipment: data.shipment,
    },
  });
});

export const guestTrack = asyncHandler(async (req, res) => {
  const data = await orderService.guestTrackOrder(req.body);
  res.json({ success: true, data });
});

import {downloadInvoice} from "../services/invoice.service.js";
export const getInvoice = asyncHandler(async (req, res) => {
  const { user, guestToken } = getTokenCtx(req);
  if (!user) return res.status(401).json({success:false,message:"Sign in to download invoices"});
  if(user.role!=="customer" && user.role!=="super_admin" && !req.permissions?.has("order:invoice"))
    return res.status(403).json({success:false,message:"Invoice permission required"});
  const { order } = await orderService.getOrderDetails(req.params.orderNumber, { user, guestToken });
  downloadInvoice(order,res);
});
