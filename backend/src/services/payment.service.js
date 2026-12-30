import crypto from "node:crypto";
import Razorpay from "razorpay";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import Coupon from "../models/Coupon.js";
import CouponRedemption from "../models/CouponRedemption.js";
import Counter from "../models/Counter.js";
import Refund from "../models/Refund.js";
import WebhookEvent from "../models/WebhookEvent.js";
import AppError from "../utils/AppError.js";
import { dispatchNotification } from "./notification.service.js";

export function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function isRazorpayLiveEnabled() {
  return process.env.RAZORPAY_LIVE_MODE === "true" && process.env.RAZORPAY_KEY_ID?.startsWith("rzp_live_");
}

export function isAllowedRazorpayKey() {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  return keyId.startsWith("rzp_test_") || (process.env.RAZORPAY_LIVE_MODE === "true" && keyId.startsWith("rzp_live_"));
}

export function getRazorpayClient() {
  if (!isRazorpayConfigured() || !isAllowedRazorpayKey()) {
    return null;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

function getFinancialYear() {
  const now = new Date(Date.now()+330*60000);
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}-${endShort}`;
}

export async function allocateInvoiceNumber(session = null) {
  const fy = getFinancialYear();
  const counter = await Counter.findOneAndUpdate(
    { _id: `invoice:${fy}` },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, ...(session ? { session } : {}) }
  );
  return {
    number: `INV/${fy}/${String(counter.seq).padStart(6, "0")}`,
    financialYear: fy,
    issuedAt: new Date(),
  };
}

export async function createGatewayOrder({ order }) {
  if (process.env.NODE_ENV !== "test" && (!isRazorpayConfigured() || !isAllowedRazorpayKey())) {
    throw new AppError("Payment gateway unavailable",503,"PAYMENT_GATEWAY_UNCONFIGURED");
  }
  const client = getRazorpayClient();
  const amount = order.pricing?.grandTotal ?? order.totalAmount;

  if (client) {
    const rzpOrder = await client.orders.create({
      amount,
      currency: "INR",
      receipt: order.orderNumber,
      notes: { orderId: order._id.toString() },
    }).catch(()=>{throw new AppError("Sandbox order creation failed",502,"GATEWAY_UNAVAILABLE")});
    if (!rzpOrder.id || rzpOrder.amount!==amount || rzpOrder.currency!=="INR")
      throw new AppError("Gateway order mismatch",502,"GATEWAY_ORDER_MISMATCH");
    return {
      gateway: "razorpay",
      keyId: process.env.RAZORPAY_KEY_ID,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      isTestStub: false,
    };
  }

  // Test-mode fallback when Razorpay keys are not configured in env
  const stubOrderId = `order_test_${crypto.randomBytes(8).toString("hex")}`;
  return {
    gateway: "razorpay",
    keyId: "rzp_test_unconfigured",
    razorpayOrderId: stubOrderId,
    amount,
    currency: "INR",
    isTestStub: true,
  };
}

export function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new AppError(
      "Razorpay secret is not configured. Payment cannot be verified.",
      500,
      "PAYMENT_GATEWAY_UNCONFIGURED"
    );
  }
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");

  const sigBuf = Buffer.from(String(razorpaySignature || ""));
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  return true;
}

// Atlas supports multi-document transactions; local standalone MongoDB uses
// the same conditional claim and stock guards without transaction support.
mongoose.set("transactionAsyncLocalStorage", true);
export async function confirmOrderPayment(input) {
  const topology = mongoose.connection.getClient().topology?.description.type;
  const result = ["ReplicaSetWithPrimary","Sharded"].includes(topology)
    ? await mongoose.connection.transaction(() => applyCapture(input))
    : await applyCapture(input);
  const { order } = result;
  if (!result.alreadyConfirmed && !result.duplicate)
    await notifyConfirmed(order).catch(() => console.warn("Confirmation notification unavailable"));
  return result;
}

async function applyCapture({
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  method = "upi",
  amountPaise,
  signatureVerified = false,
  webhookEventId = null,
}) {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  const expectedAmount = order.pricing?.grandTotal ?? order.totalAmount;
  if (amountPaise !== undefined && Number(amountPaise) !== Number(expectedAmount)) {
    throw new AppError("Payment amount mismatch", 400, "PAYMENT_AMOUNT_MISMATCH");
  }

  if (!razorpayPaymentId || order.razorpayOrderId !== razorpayOrderId || !signatureVerified)
    throw new AppError("Invalid payment reference",400,"INVALID_PAYMENT");
  const claimed = await Order.findOneAndUpdate(
    {_id:orderId,status:"pending_payment",captureClaim:null},
    {$set:{captureClaim:razorpayPaymentId}}
  );
  if (!claimed) {
    const current=await Order.findById(orderId).select("+captureClaim");
    const prior=await Payment.findOne({orderId,status:"captured"}).sort({createdAt:1});
    if (current.status==="pending_payment") throw new AppError("Capture in progress; retry verification",409,"CAPTURE_PENDING");
    if (prior?.razorpayPaymentId===razorpayPaymentId || current.captureClaim===razorpayPaymentId)
      return {order:current,alreadyConfirmed:true};
    if(current.status!=="cancelled"&&!prior)throw new AppError("Payment requires review",409);
    const extra=await Payment.findOneAndUpdate({orderId,razorpayPaymentId},
      {$setOnInsert:{orderId,razorpayOrderId,razorpayPaymentId,method,amount:expectedAmount,status:"captured",signatureVerified:true,capturedAt:new Date()}},
      {new:true,upsert:true});
    await Refund.updateOne({orderId,paymentId:extra._id,source:"duplicate_payment"},
      {$setOnInsert:{reason:prior?"duplicate_payment":"cancelled",amount:expectedAmount,status:"requested",requestedBy:{type:"system"}}},{upsert:true});
    return {order:current,duplicate:true};
  }
  {
    // Convert reservation to stock deduction once per order.
    for (const item of order.items) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, ...(item.variantValue && {variants:{$elemMatch:{value:item.variantValue,stock:{$gte:item.quantity},reserved:{$gte:item.quantity}}}}), stock:{$gte:item.quantity}, reserved:{$gte:item.quantity} },
        { $inc: { stock: -item.quantity, reserved: -item.quantity, soldCount: item.quantity, ...(item.variantValue && {"variants.$.stock":-item.quantity,"variants.$.reserved":-item.quantity}) } },
        { new: true }
      );
      if(!updated)throw new AppError("Reservation needs manual reconciliation",409,"RESERVATION_CONFLICT");
      if (updated) {
        await StockMovement.create({
          product: item.product,
          type: "sale",
          delta: -item.quantity,
          reservedDelta: -item.quantity,
          previousStock: updated.stock + item.quantity,
          newStock: updated.stock,
          reservedAfter: Math.max(0, updated.reserved),
          reason: "Order payment captured",
          refType: "order",
          refId: order._id,
          actorType: "system",
        });
      }
    }
  }

  if (order.coupon) {
    await Coupon.findByIdAndUpdate(order.coupon, { $inc: { usedCount: 1 } });
    await CouponRedemption.findOneAndUpdate(
      { orderId: order._id },
      { status: "redeemed", redeemedAt: new Date() }
    );
  }

  const invoice = order.invoice?.number ? order.invoice : await allocateInvoiceNumber();

  await Payment.findOneAndUpdate(
    { razorpayPaymentId, orderId: order._id },
    {
      orderId: order._id,
      gateway: "razorpay",
      razorpayOrderId,
      razorpayPaymentId,
      method,
      amount: expectedAmount,
      currency: "INR",
      status: "captured",
      signatureVerified,
      capturedAt: new Date(),
      ...(webhookEventId ? { $addToSet: { webhookEventIds: webhookEventId } } : {}),
    },
    { upsert: true, new: true }
  );

  order.status = "confirmed";
  order.paymentStatus = "paid";
  order.confirmedAt = new Date();
  order.invoice = invoice;
  order.timeline.push({
    status: "confirmed",
    at: new Date(),
    actorType: "system",
    note: `Payment captured (${razorpayPaymentId})`,
  });
  await order.save();

  return { order };
}

async function notifyConfirmed(order) {
  const invoice = order.invoice;
  const recipientEmail = order.customer?.email || order.customerEmail || order.guest?.email;
  if (recipientEmail) {
    await dispatchNotification({
      recipientType: order.user ? "customer" : "guest",
      userId: order.user,
      email: recipientEmail,
      channel: "email",
      template: "order_confirmation",
      subject: `Order ${order.orderNumber} confirmed`,
      body: `Thank you for your order ${order.orderNumber}. Invoice ${invoice.number} has been issued.`,
      relatedType: "order",
      relatedId: order._id,
    });
  }

}

// Recover a missed checkout callback directly from authenticated gateway data.
export async function syncPendingPayment(order, client = getRazorpayClient(), {guardRetry=false}={}) {
  if (order.status !== "pending_payment" || !order.razorpayOrderId || !client) return order;
  const response = await client.orders.fetchPayments(order.razorpayOrderId).catch(() => {
    throw new AppError("Could not check Razorpay. Please retry.", 502, "GATEWAY_UNAVAILABLE");
  });
  const captured = response.items?.find(p => p.order_id === order.razorpayOrderId &&
    p.id && p.status === "captured" && p.currency === "INR" && Number.isSafeInteger(p.amount));
  if (!captured) {
    // A bank authorization can precede capture. Never offer a second charge then.
    if (guardRetry && response.items?.some(p=>p.order_id===order.razorpayOrderId && p.status==="authorized"))
      throw new AppError("Payment authorized. Waiting for capture; do not pay again.",409,"CAPTURE_PENDING");
    return order;
  }
  return (await confirmOrderPayment({
    orderId:order._id, razorpayOrderId:order.razorpayOrderId, razorpayPaymentId:captured.id,
    amountPaise:captured.amount, method:captured.method, signatureVerified:true
  })).order;
}

// Hosted callbacks can arrive late, and a bank popup can close the browser tab.
// Bound the work per sweep; expired reservations are checked by the expiry job.
export async function refreshPendingPayments(client = getRazorpayClient()) {
  if (!client) return;
  const orders = await Order.find({
    status:"pending_payment", captureClaim:null, razorpayOrderId:{$type:"string"},
    createdAt:{$lt:new Date(Date.now()-30000)}, reservationExpiresAt:{$gt:new Date()}
  }).sort({createdAt:1}).limit(20);
  for(const order of orders) {
    try { await syncPendingPayment(order,client); }
    catch(error) { console.warn("Payment check deferred",order.orderNumber,error.code); }
  }
}

export async function verifyClientPayment(body) {
  const razorpayOrderId = body.razorpay_order_id ?? body.razorpayOrderId;
  const razorpayPaymentId = body.razorpay_payment_id ?? body.razorpayPaymentId;
  const razorpaySignature = body.razorpay_signature ?? body.razorpaySignature;
  if (![razorpayOrderId, razorpayPaymentId, razorpaySignature].every(v => typeof v === "string" && v.trim())) {
    throw new AppError("Missing payment identifiers or signature", 400, "VALIDATION_ERROR");
  }
  const valid = verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature });
  if (!valid) {
    throw new AppError("Invalid payment signature", 400, "PAYMENT_SIGNATURE_INVALID");
  }

  const order = await Order.findOne({ razorpayOrderId });
  if (!order) {
    throw new AppError("Order not found for payment", 404, "ORDER_NOT_FOUND");
  }

  const gateway=getRazorpayClient();
  let remote;
  if (gateway) {
    // The SDK can report success before Razorpay exposes the capture.
    for (const delay of [0, 1000, 2500, 4000]) {
      if (delay) await new Promise(resolve=>setTimeout(resolve,delay));
      remote=await gateway.payments.fetch(razorpayPaymentId).catch(()=>{
        throw new AppError("Unable to verify capture. Retry verification.",502,"GATEWAY_UNAVAILABLE");
      });
      if(remote.status!=="authorized" || remote.order_id!==razorpayOrderId || remote.id!==razorpayPaymentId)break;
    }
    if(remote.id!==razorpayPaymentId || remote.order_id!==razorpayOrderId || remote.currency!=="INR" || remote.status!=="captured" || !Number.isSafeInteger(remote.amount))
      throw new AppError("Payment not captured",409,"CAPTURE_PENDING");
  } else if(process.env.NODE_ENV!=="test") throw new AppError("Sandbox unavailable",503);
  return confirmOrderPayment({
    amountPaise:remote?.amount,method:remote?.method,
    orderId: order._id,
    razorpayOrderId,
    razorpayPaymentId,
    signatureVerified: true,
  });
}

export async function processRazorpayWebhook({ rawBody, signature, eventId, parsedBody }) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    throw new AppError("Webhook secret not configured", 500, "PAYMENT_GATEWAY_UNCONFIGURED");
  }

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const sigBuf = Buffer.from(String(signature || ""));
  const expBuf = Buffer.from(expected);
  const signatureValid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

  if (!signatureValid) {
    throw new AppError("Invalid webhook signature", 400, "PAYMENT_SIGNATURE_INVALID");
  }

  const evtId = eventId || crypto.createHash("sha256").update(rawBody).digest("hex");
  const existingEvt = await WebhookEvent.findOne({ provider: "razorpay", eventId: evtId });
  if (existingEvt && existingEvt.status === "processed") {
    return { received: true, duplicate: true };
  }

  const evtDoc = await WebhookEvent.findOneAndUpdate(
    { provider: "razorpay", eventId: evtId },
    {
      provider: "razorpay",
      eventId: evtId,
      eventType: parsedBody?.event || "unknown",
      payload: {event:parsedBody.event,entityId:parsedBody.payload?.payment?.entity?.id || parsedBody.payload?.refund?.entity?.id},
      signatureValid: true,
      status: "received",
      receivedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  try {
    const eventType = parsedBody?.event;
    if (eventType === "payment.captured") {
      const entity = parsedBody.payload?.payment?.entity || {};
      if(!entity.id||!entity.order_id||!Number.isSafeInteger(entity.amount)||entity.currency!=="INR"||entity.status!=="captured")
        throw new AppError("Malformed capture event",400);
      const order = await Order.findOne({ razorpayOrderId: entity.order_id });
      if (!order) throw new AppError("Unmatched gateway order",409,"ORDER_NOT_MATCHED");
      if (order) {
        await confirmOrderPayment({
          orderId: order._id,
          razorpayOrderId: entity.order_id,
          razorpayPaymentId: entity.id,
          method: entity.method || "upi",
          amountPaise: entity.amount,
          signatureVerified: true,
          webhookEventId: evtId,
        });
      }
    } else if (eventType === "payment.failed") {
      const entity = parsedBody.payload?.payment?.entity || {};
      if(!entity.id||!entity.order_id)throw new AppError("Malformed failure event",400);
      const order = await Order.findOne({ razorpayOrderId: entity.order_id });
      if (order && entity.id && order.status==="pending_payment") {
        await Order.updateOne({_id:order._id,status:"pending_payment",captureClaim:null},{$set:{paymentStatus:"failed"}});
        await Payment.updateOne(
          { orderId:order._id, razorpayPaymentId:entity.id },
          {$setOnInsert:{razorpayOrderId:entity.order_id,status:"failed",amount:entity.amount??order.totalAmount,
            failureCode:entity.error_code||"",failureReason:entity.error_description||""}},
          { upsert: true }
        );
      }
    } else if (["refund.processed","refund.failed"].includes(eventType)) {
      await syncRefund(parsedBody.payload?.refund?.entity);
    }

    evtDoc.status = "processed";
    evtDoc.processedAt = new Date();
    await evtDoc.save();
    return { received: true };
  } catch (err) {
    evtDoc.status = "failed";
    evtDoc.error = err.message;
    await evtDoc.save();
    throw err;
  }
}

// Read-only provider recovery: never resubmit a refund after a lost callback.
export async function refreshPendingRefunds(client=getRazorpayClient()){
  if(!client)return 0;
  let failures=0;
  for await(const refund of Refund.find({status:"processing",razorpayRefundId:{$type:"string"}}).lean().cursor()){
    try{
      const remote=await client.refunds.fetch(refund.razorpayRefundId);
      if(remote.id!==refund.razorpayRefundId || remote.currency!=="INR" ||
         remote.amount!==refund.amount)throw new Error("Refund mismatch");
      await syncRefund(remote);
    }catch{failures++}
  }
  return failures;
}

export async function syncRefund(entity) {
  if (!entity?.id || !entity.payment_id) throw new AppError("Missing refund reference",400);
  const payment=await Payment.findOne({razorpayPaymentId:entity.payment_id});
  if(!payment)throw new AppError("Payment not found",404);
  if(entity.notes?.refundId && mongoose.isValidObjectId(entity.notes.refundId)){
    await Refund.updateOne({_id:entity.notes.refundId,paymentId:payment._id,amount:entity.amount,status:"processing",razorpayRefundId:null},
      {$set:{razorpayRefundId:entity.id}});
  }
  const refund=await Refund.findOne({paymentId:payment._id,razorpayRefundId:entity.id});
  if(!refund || refund.amount!==entity.amount)throw new AppError("Refund not matched",409);
  if(entity.status==="failed") {
    const failed=await Refund.updateOne({_id:refund.id,status:"processing",razorpayRefundId:entity.id},{$set:{status:"failed"}});
    if(failed.modifiedCount)await Payment.updateOne({_id:payment.id,refundInProgress:refund.id},{$unset:{refundInProgress:1}});
    return;
  }
  if(entity.status!=="processed")return;
  const changed=await Refund.updateOne({_id:refund.id,status:"processing",razorpayRefundId:entity.id},{$set:{status:"processed",processedAt:new Date()}});
  if(!changed.modifiedCount && !await Refund.exists({_id:refund.id,status:"processed",razorpayRefundId:entity.id}))return;
  const all=await Refund.find({paymentId:payment._id,status:"processed"});
  const sum=all.reduce((n,r)=>n+r.amount,0);
  await Payment.updateOne({_id:payment.id},{$max:{refundedAmount:sum}});
  await Payment.updateOne({_id:payment.id,refundInProgress:refund.id},{$unset:{refundInProgress:1}});
  if(refund.source!=="duplicate_payment")await Order.updateOne({_id:refund.orderId,paymentStatus:{$ne:"refunded"}},
    {$set:{paymentStatus:sum>=payment.amount?"refunded":"partially_refunded"}});
  if(changed.modifiedCount){
    const order=await Order.findById(refund.orderId);
    if(order)await dispatchNotification({recipientType:order.user?"customer":"guest",userId:order.user,
      email:order.customer?.email||order.guest?.email,channel:"email",template:"refund_processed",
      subject:"Refund processed: "+order.orderNumber,body:"Refund of INR "+(refund.amount/100).toFixed(2)+" processed.",
      relatedType:"refund",relatedId:refund._id});
  }
}

async function collectPages(fetchPage) {
  const records=[];
  for(let skip=0;skip<10000;skip+=100){
    const {items}=await fetchPage({count:100,skip});
    if(!Array.isArray(items)) throw new AppError("Invalid gateway response",502);
    records.push(...items);
    if(items.length<100)return records;
  }
  throw new AppError("Gateway report too large; narrow the period",422);
}

export function compareSettlementRows(rows,payments,refunds){
  const local=new Map([
    ...payments.filter(p=>p.razorpayPaymentId).map(p=>[p.razorpayPaymentId,p]),
    ...refunds.filter(r=>r.razorpayRefundId).map(r=>[r.razorpayRefundId,r])
  ]);
  const seen=new Set(),issues=[];
  for(const row of rows){
    if(!["payment","refund"].includes(row.type))continue;
    const id=row.entity_id,record=local.get(id);
    const amount=Number(row.amount);
    const type=seen.has(id)?"DUPLICATE_SETTLEMENT":!record?"MISSING_LOCAL_RECORD":
      amount!==record.amount?"SETTLEMENT_AMOUNT_MISMATCH":
      !["processed","captured"].includes(record.status)?"STATUS_MISMATCH":null;
    if(type)issues.push({type,id,expected:record?.amount??null,actual:amount});
    seen.add(id);
  }
  return issues;
}

export async function reconcileSandbox(period) {
  const client=getRazorpayClient();
  if(!client)return {available:false,reason:"Razorpay sandbox credentials missing"};
  if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(period))throw new AppError("Expected YYYY-MM",400);
  const [year,month]=period.split("-").map(Number);
  const start=Date.UTC(year,month-1,1)/1000,end=Date.UTC(year,month,1)/1000;
  try{
    const [rows,remote]=await Promise.all([
      collectPages(p=>client.settlements.reports({...p,year,month})),
      collectPages(p=>client.payments.all({...p,from:start,to:end-1}))
    ]);
    const payments=await Payment.find().lean();
    const refunds=await Refund.find().lean();
    const issues=compareSettlementRows(rows,payments,refunds);
    const local=new Map(payments.map(p=>[p.razorpayPaymentId,p]));
    const ids=new Set();
    for(const item of remote){
      if(!["captured","refunded"].includes(item.status))continue;
      const p=local.get(item.id);
      const type=ids.has(item.id)?"DUPLICATE_GATEWAY_PAYMENT":!p?"MISSING_LOCAL_PAYMENT":
        p.amount!==item.amount||p.razorpayOrderId!==item.order_id?"PAYMENT_MISMATCH":
        p.status!=="captured"?"CAPTURE_NOT_APPLIED":null;
      if(type)issues.push({type,id:item.id,expected:p?.amount??null,actual:item.amount});
      ids.add(item.id);
    }
    for(const p of payments){
      const at=new Date(p.createdAt).getTime()/1000;
      if(p.status==="captured"&&at>=start&&at<end&&!ids.has(p.razorpayPaymentId))
        issues.push({type:"CHECK_GATEWAY_DATE_OR_MISSING",id:p.razorpayPaymentId,expected:p.amount});
    }
    return {available:true,period,settlementRows:rows.length,payments:remote.length,issues};
  }catch{
    throw new AppError("Sandbox reconciliation unavailable; check credentials and settlement report access",502);
  }
}

export async function runPaymentReconciliation() {
  const [orders, payments, refunds] = await Promise.all([
    Order.find({ status: { $ne: "cancelled" } }).lean(),
    Payment.find().lean(),
    Refund.find().lean(),
  ]);

  const paymentByOrder = new Map();
  for (const p of payments) {
    const key = p.orderId.toString();
    const list = paymentByOrder.get(key) || [];
    list.push(p);
    paymentByOrder.set(key, list);
  }

  const discrepancies = [];
  for (const order of orders) {
    const orderPayments = paymentByOrder.get(order._id.toString()) || [];
    const captured = orderPayments.filter((p) => p.status === "captured");
    const expected = order.pricing?.grandTotal ?? order.totalAmount;

    if (order.paymentStatus === "paid" && captured.length === 0) {
      discrepancies.push({
        type: "MISSING_PAYMENT_RECORD",
        orderNumber: order.orderNumber,
        orderId: order._id,
        expectedAmount: expected,
        capturedAmount: 0,
      });
    } else if (captured.length > 1) {
      discrepancies.push({
        type: "DUPLICATE_CAPTURE",
        orderNumber: order.orderNumber,
        orderId: order._id,
        expectedAmount: expected,
        capturedAmount: captured.reduce((s, p) => s + p.amount, 0),
      });
    } else if (captured.length === 1 && captured[0].amount !== expected) {
      discrepancies.push({
        type: "AMOUNT_MISMATCH",
        orderNumber: order.orderNumber,
        orderId: order._id,
        expectedAmount: expected,
        capturedAmount: captured[0].amount,
      });
    }
  }

  return {
    checkedOrders: orders.length,
    totalPayments: payments.length,
    totalRefunds: refunds.length,
    discrepancyCount: discrepancies.length,
    discrepancies,
    ranAt: new Date().toISOString(),
  };
}
