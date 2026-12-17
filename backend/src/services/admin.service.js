import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import User from "../models/User.js";
import StockMovement from "../models/StockMovement.js";
import Payment from "../models/Payment.js";
import Refund from "../models/Refund.js";
import Shipment from "../models/Shipment.js";
import Review from "../models/Review.js";
import Setting from "../models/Setting.js";
import AppError from "../utils/AppError.js";
import { parsePagination } from "../utils/pagination.js";
import { ORDER_STATUS_TRANSITIONS } from "../utils/constants.js";
import { recordAuditLog } from "../utils/audit.js";
import { sanitizePlainText } from "../utils/sanitize.js";
import { recalculateProductRating } from "./review.service.js";
import { dispatchNotification } from "./notification.service.js";
import { runPaymentReconciliation,getRazorpayClient,syncRefund } from "./payment.service.js";
import { allocateInvoiceNumber } from "./payment.service.js";
import { cancelCustomerOrder } from "./order.service.js";

function getDateWindow(range = "30d", startStr, endStr) {
  const end = endStr ? new Date(endStr) : new Date();
  let start;
  if (startStr) {
    start = new Date(startStr);
  } else if (range === "today") {
    start = new Date();
    start.setHours(0, 0, 0, 0);
  } else if (range === "7d") {
    start = new Date(Date.now() - 7 * 86400000);
  } else if (range === "month") {
    start = new Date(end.getFullYear(), end.getMonth(), 1);
  } else {
    start = new Date(Date.now() - 30 * 86400000);
  }
  return { start, end };
}

export async function getDashboardOverview(query = {}) {
  const { start, end } = getDateWindow(query.range, query.start, query.end);
  const dateFilter = { createdAt: { $gte: start, $lte: end } };

  const [
    revenueAgg,
    refundedAgg,
    totalOrders,
    pendingOrders,
    completedOrders,
    cancelledOrders,
    totalCustomers,
    newCustomers,
    totalProducts,
    lowStockProducts,
    pendingReviews,
    pendingRefunds,
    recentOrders,
    salesByDay,
    topProducts,
    categoryPerf,
    paymentMethods,
  ] = await Promise.all([
    Order.aggregate([
      {
        $match: {
          paymentStatus: { $in: ["paid", "partially_refunded", "refunded"] },
          status: { $in: ["confirmed", "processing", "packed", "shipped", "delivered"] },
        },
      },
      { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" } } },
    ]),
    Refund.aggregate([
      { $match: { status: "processed", processedAt: { $gte: start, $lte: end } } },
      { $group: { _id: null, totalRefunded: { $sum: "$amount" } } },
    ]),
    Order.countDocuments(),
    Order.countDocuments({ status: { $in: ["confirmed", "processing", "pending_payment", "pending"] } }),
    Order.countDocuments({ ...dateFilter, status: "delivered" }),
    Order.countDocuments({ ...dateFilter, status: "cancelled" }),
    User.countDocuments({ role: "customer", status: { $ne: "deleted" } }),
    User.countDocuments({ role: "customer", ...dateFilter }),
    Product.countDocuments({ status: "published", deletedAt: null }),
    Product.find({
      deletedAt: null,
      $expr: { $lte: [{ $subtract: ["$stock", "$reserved"] }, "$lowStockThreshold"] },
    })
      .sort({ stock: 1 })
      .select("name slug sku stock reserved lowStockThreshold categoryLabel price"),
    Review.countDocuments({ status: "pending", deletedAt: null }),
    Refund.countDocuments({ status: "requested" }),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("user", "name email")
      .select("orderNumber totalAmount status paymentStatus customer createdAt user"),
    Order.aggregate([
      { $match: { ...dateFilter, paymentStatus: { $in: ["paid", "partially_refunded", "refunded"] }, status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
    Order.aggregate([
      { $match: { ...dateFilter, paymentStatus: { $in: ["paid", "partially_refunded", "refunded"] }, status: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          name: { $first: "$items.name" },
          units: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
    ]),
    Product.aggregate([
      { $match: { status: "published", deletedAt: null } },
      {
        $group: {
          _id: "$category",
          categoryLabel: { $first: "$categoryLabel" },
          products: { $sum: 1 },
          soldCount: { $sum: "$soldCount" },
        },
      },
      { $sort: { soldCount: -1 } },
    ]),
    Payment.aggregate([
      { $match: { status: "captured" } },
      { $group: { _id: "$method", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
  ]);

  const grossRevenue = revenueAgg[0]?.totalRevenue || 0;
  const refundedTotal = refundedAgg[0]?.totalRefunded || 0;
  const netRevenue = Math.max(0, grossRevenue - refundedTotal);
  const toPackCount = await Order.countDocuments({ status: { $in: ["confirmed", "processing"] } });

  return {
    metrics: {
      totalRevenue: netRevenue,
      grossRevenue,
      refundedTotal,
      totalOrders,
      totalCustomers,
      newCustomers,
      totalProducts,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      lowStockCount: lowStockProducts.length,
    },
    actionQueue: {
      toPack: toPackCount,
      pendingRefunds,
      pendingReviews,
      lowStock: lowStockProducts.length,
    },
    lowStockProducts: lowStockProducts.slice(0, 10),
    recentOrders,
    salesSeries: salesByDay.map((d) => ({
      date: d._id,
      revenue: d.revenue,
      orders: d.orders,
    })),
    topProducts,
    categoryPerformance: categoryPerf,
    paymentMethods,
  };
}

export async function listOrders(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};

  if (query.status && query.status !== "all") filter.status = query.status;
  if (query.paymentStatus && query.paymentStatus !== "all") filter.paymentStatus = query.paymentStatus;
  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(String(query.search).trim().slice(0,100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { orderNumber: regex },
      { "shippingAddress.fullName": regex },
      { customerEmail: regex },
      { "shippingAddress.phone": regex },
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).populate("user", "name email"),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getOrderById(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Invalid order ID", 400, "VALIDATION_ERROR");
  const order = await Order.findById(id).populate("user", "name email phone");
  if (!order) throw new AppError("Order not found", 404, "NOT_FOUND");
  const [shipment, payment, refunds] = await Promise.all([
    Shipment.findOne({ orderId: order._id }),
    Payment.findOne({ orderId: order._id }).sort({ createdAt: -1 }),
    Refund.find({ orderId: order._id }).sort({ createdAt: -1 }),
  ]);
  return { order, shipment, payment, refunds };
}

export async function updateOrderStatus(id, { status, paymentStatus, note = "" }, actingUser, req = null) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Invalid order ID", 400, "VALIDATION_ERROR");
  const order = await Order.findById(id).populate("user", "name email");
  if (!order) throw new AppError("Order not found", 404, "NOT_FOUND");

  const before = { status: order.status, paymentStatus: order.paymentStatus };
  if ((paymentStatus && paymentStatus !== order.paymentStatus) ||
      (status === "confirmed" && order.paymentStatus !== "paid")) {
    throw new AppError("Use the payment or refund workflow", 409, "PAYMENT_WORKFLOW_REQUIRED");
  }

  if (status && status !== order.status) {
    if(status==="cancelled"){
      if(!note.trim())throw new AppError("Cancellation reason required",400);
      const result=await cancelCustomerOrder(order.orderNumber,{user:actingUser,reason:note,staff:true});
      await recordAuditLog({req,actorType:"admin",actorId:actingUser._id,action:"order.cancel",entityType:"order",entityId:order._id,summary:note});
      return result.order;
    }
    const allowed = ORDER_STATUS_TRANSITIONS[order.status] || [];
    if (!allowed.includes(status)) {
      throw new AppError(
        `Cannot transition order from ${order.status} to ${status}`,
        409,
        "INVALID_TRANSITION",
        { from: order.status, to: status, allowed }
      );
    }

    if (status === "shipped") {
      const shipment = await Shipment.findOne({ orderId: order._id });
      if (!shipment) {
        throw new AppError(
          "Create a shipment with courier and tracking number before marking shipped.",
          409,
          "SHIPMENT_REQUIRED"
        );
      }
    }

    order.status = status;
    if (status === "confirmed" && !order.confirmedAt) {
      order.confirmedAt = new Date();
      if (!order.invoice?.number) order.invoice = await allocateInvoiceNumber();
    }
    if (status === "delivered") {
      order.deliveredAt = new Date();
    }

    order.timeline.push({
      status,
      at: new Date(),
      actorType: "admin",
      actorId: actingUser?._id || null,
      note: sanitizePlainText(note, 200),
    });
  }

  if (paymentStatus && paymentStatus !== order.paymentStatus) {
    order.paymentStatus = paymentStatus;
  }

  await order.save();

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser?._id,
    action: "order.status_update",
    entityType: "order",
    entityId: order._id,
    summary: `Order ${order.orderNumber} updated to ${order.status}`,
    before,
    after: { status: order.status, paymentStatus: order.paymentStatus },
  });

  const email = order.customer?.email || order.customerEmail || order.user?.email;
  if (email && status === "delivered") {
    await dispatchNotification({
      recipientType: order.user ? "customer" : "guest",
      userId: order.user?._id || order.user,
      email,
      channel: "email",
      template: "order_delivered",
      subject: `Order ${order.orderNumber} delivered`,
      body: `Your craft kit order ${order.orderNumber} has been delivered. Enjoy making!`,
      relatedType: "order",
      relatedId: order._id,
    });
  }

  return order;
}

export async function addOrderNote(id, text, actingUser, req = null) {
  const order = await Order.findById(id);
  if (!order) throw new AppError("Order not found", 404, "NOT_FOUND");
  order.notes.push({
    text: sanitizePlainText(text, 500),
    adminId: actingUser._id,
    adminName: actingUser.name,
  });
  await order.save();

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: "order.note_add",
    entityType: "order",
    entityId: order._id,
    summary: `Added internal note to ${order.orderNumber}`,
  });

  return order;
}

export async function createShipmentForOrder(orderId, payload, actingUser, req = null) {
  const order = await Order.findById(orderId).populate("user", "name email");
  if (!order) throw new AppError("Order not found", 404, "NOT_FOUND");

  if (order.paymentStatus !== "paid" || !["confirmed","processing","packed"].includes(order.status)) {
    throw new AppError("Order is not ready for dispatch", 409, "INVALID_TRANSITION");
  }
  const trackingNumber = String(payload.trackingNumber || "").trim();
  const courierName = String(payload.courier?.name || payload.courierName || "").trim();
  if (!courierName || trackingNumber.length < 5) {
    throw new AppError("Courier name and valid tracking number (>=5 chars) required", 400, "VALIDATION_ERROR");
  }

  const template = payload.courier?.trackingUrlTemplate || "";
  const trackingUrl = template ? template.replace("{awb}", encodeURIComponent(trackingNumber)) : "";

  const shipment = await Shipment.create({
    orderId: order._id,
    items: order.items.map((i) => ({ productId: i.product, name: i.name, quantity: i.quantity })),
    courier: { name: courierName, trackingUrlTemplate: template },
    trackingNumber,
    trackingUrl,
    weightGrams: Number(payload.weightGrams || 1000),
    status: "label_created",
    dispatchedAt: new Date(),
    events: [
      {
        status: "label_created",
        description: `Shipment created via ${courierName}`,
        at: new Date(),
        source: "admin",
      },
    ],
  });

  if (["confirmed", "processing", "packed"].includes(order.status)) {
    order.status = "shipped";
    order.timeline.push({
      status: "shipped",
      at: new Date(),
      actorType: "admin",
      actorId: actingUser._id,
      note: `Shipped via ${courierName} (${trackingNumber})`,
    });
    await order.save();
  }

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: "shipment.create",
    entityType: "shipment",
    entityId: shipment._id,
    summary: `Created shipment ${trackingNumber} for ${order.orderNumber}`,
  });

  const email = order.customer?.email || order.customerEmail || order.user?.email;
  if (email) {
    await dispatchNotification({
      recipientType: order.user ? "customer" : "guest",
      userId: order.user?._id || order.user,
      email,
      channel: "email",
      template: "order_shipped",
      subject: `Your order ${order.orderNumber} is on its way`,
      body: `Shipped via ${courierName}. Tracking number: ${trackingNumber}. ${trackingUrl}`,
      relatedType: "order",
      relatedId: order._id,
    });
  }

  return { shipment, order };
}

export async function listShipments(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (query.status && query.status !== "all") filter.status = query.status;
  const [shipments, total] = await Promise.all([
    Shipment.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("orderId", "orderNumber status customer"),
    Shipment.countDocuments(filter),
  ]);
  return {
    shipments,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function updateShipmentStatus(shipmentId, { status, description, location }, actingUser, req = null) {
  const shipment = await Shipment.findById(shipmentId);
  if (!shipment) throw new AppError("Shipment not found", 404, "NOT_FOUND");

  if (status) shipment.status = status;
  shipment.events.push({
    status: status || shipment.status,
    description: sanitizePlainText(description || `Status updated to ${status}`, 200),
    location: sanitizePlainText(location || "", 100),
    at: new Date(),
    source: "admin",
  });

  if (status === "delivered") {
    shipment.deliveredAt = new Date();
    const order = await Order.findById(shipment.orderId);
    if (order && order.status !== "delivered") {
      order.status = "delivered";
      order.deliveredAt = new Date();
      order.timeline.push({
        status: "delivered",
        at: new Date(),
        actorType: "admin",
        actorId: actingUser._id,
        note: "Shipment delivered",
      });
      await order.save();
    }
  }

  await shipment.save();
  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: "shipment.update",
    entityType: "shipment",
    entityId: shipment._id,
    summary: `Updated shipment ${shipment.trackingNumber} to ${shipment.status}`,
  });
  return shipment;
}

export async function listRefunds(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (query.status && query.status !== "all") filter.status = query.status;
  const [refunds, total] = await Promise.all([
    Refund.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("orderId", "orderNumber totalAmount paymentStatus customer"),
    Refund.countDocuments(filter),
  ]);
  return {
    refunds,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function decideRefund(refundId, { decision, amount, restock = false, message = "" }, actingUser, req = null) {
  const refund = await Refund.findById(refundId);
  if (!refund) throw new AppError("Refund not found", 404, "NOT_FOUND");
  if (!["requested", "failed"].includes(refund.status)) {
    throw new AppError("Refund is not in pending state", 409, "REFUND_NOT_PENDING");
  }

  const order = await Order.findById(refund.orderId);
  if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");

  refund.decidedBy = actingUser._id;
  refund.decidedAt = new Date();

  if (!["approve","reject"].includes(decision)) throw new AppError("Invalid decision",400);
  if(decision==="reject"){
    const result=await Refund.updateOne({_id:refundId,status:refund.status},{$set:{status:"rejected",decidedAt:new Date(),decidedBy:actingUser._id,rejectionReason:sanitizePlainText(message,300)}});
    if(!result.modifiedCount)throw new AppError("Refund already decided",409);
  }else{
    const client=getRazorpayClient();
    if(!client)throw new AppError("Razorpay test credentials required",503);
    const payment=await Payment.findOne({orderId:order._id,status:"captured",...(refund.paymentId?{_id:refund.paymentId}:{})}).sort({createdAt:1});
    const value=Number(amount??refund.amount);
    if(!payment||!Number.isSafeInteger(value)||value<=0||value>payment.amount)throw new AppError("Invalid refund amount",422);
    const held=await Payment.findOneAndUpdate({_id:payment._id,refundInProgress:null,
      $expr:{$lte:[{$add:[{$ifNull:["$refundedAmount",0]},value]},"$amount"]}},
      {$set:{refundInProgress:refund._id}});
    if(!held)throw new AppError("Refund exceeds available balance or another request is pending",409);
    const claimed=await Refund.findOneAndUpdate({_id:refundId,status:refund.status},
      {$set:{paymentId:payment.id,amount:value,status:"processing",decidedAt:new Date(),decidedBy:actingUser._id},$unset:{razorpayRefundId:1}});
    if(!claimed){
      await Payment.updateOne({_id:payment.id,refundInProgress:refund.id},{$unset:{refundInProgress:1}});
      throw new AppError("Refund already submitted",409);
    }
    let remote;
    try {
      remote=await client.payments.refund(payment.razorpayPaymentId,{amount:value,receipt:refund.id,notes:{refundId:refund.id}});
    }catch(err){
      if(err.statusCode===400){
        await Refund.updateOne({_id:refundId,status:"processing"},{$set:{status:"failed"}});
        await Payment.updateOne({_id:payment.id,refundInProgress:refund.id},{$unset:{refundInProgress:1}});
      }
      throw new AppError("Refund not confirmed. Check gateway before retrying.",502);
    }
    await Refund.updateOne({_id:refundId},{$set:{razorpayRefundId:remote.id}});
    await syncRefund(remote);
  }
  Object.assign(refund,(await Refund.findById(refundId)).toObject());

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: `refund.${decision}`,
    entityType: "refund",
    entityId: refund._id,
    summary: `Refund ${refund._id} ${refund.status} for ${order.orderNumber}`,
  });

  const email = order.customer?.email || order.customerEmail;
  if (email) {
    await dispatchNotification({
      recipientType: order.user ? "customer" : "guest",
      userId: order.user,
      email,
      channel: "email",
      template: "refund_update",
      subject: `Refund update for order ${order.orderNumber}`,
      body: `Your refund request status is now: ${refund.status}. ${message}`,
      relatedType: "refund",
      relatedId: refund._id,
    });
  }

  return refund;
}

export async function listCustomers(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { role: "customer", status: { $ne: "deleted" } };

  if (query.status === "blocked" || query.status === "suspended") filter.isActive = false;
  if (query.status === "active") filter.isActive = true;
  if (query.tag) filter.tags = query.tag;

  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(String(query.search).trim().slice(0,100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const [customers, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const customerIds = customers.map((c) => c._id);
  const orderStats = await Order.aggregate([
    { $match: { user: { $in: customerIds }, status: { $ne: "cancelled" } } },
    {
      $group: {
        _id: "$user",
        orderCount: { $sum: 1 },
        totalSpent: { $sum: "$totalAmount" },
        lastOrderAt: { $max: "$createdAt" },
      },
    },
  ]);
  const statsMap = new Map(orderStats.map((s) => [s._id.toString(), s]));

  return {
    customers: customers.map((c) => {
      const st = statsMap.get(c._id.toString());
      return {
        ...c,
        id: c._id,
        orderCount: st?.orderCount || 0,
        totalSpent: st?.totalSpent || 0,
        lastOrderAt: st?.lastOrderAt || null,
      };
    }),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getCustomerProfile(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Invalid customer ID", 400, "VALIDATION_ERROR");
  const customer = await User.findOne({_id:id,role:"customer",status:{$ne:"deleted"}}).lean();
  if (!customer) throw new AppError("Customer not found", 404, "NOT_FOUND");
  const orders = await Order.find({ user: id }).sort({ createdAt: -1 }).limit(20);
  return { customer: { ...customer, id: customer._id }, orders };
}

export async function toggleCustomerBlock(id, isActive, reason = "", actingUser = null, req = null) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Invalid customer ID", 400, "VALIDATION_ERROR");
  const active = Boolean(isActive);
  const customer = await User.findOneAndUpdate(
    {_id:id,role:"customer",status:{$ne:"deleted"}},
    {
      isActive: active,
      status: active ? "active" : "suspended",
      suspendedReason: active ? "" : sanitizePlainText(reason || "Suspended by admin", 300),
      ...(active ? {} : { refreshTokens: [] }),
    },
    { new: true }
  );
  if (!customer) throw new AppError("Customer not found", 404, "NOT_FOUND");

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser?._id,
    action: active ? "customer.reactivate" : "customer.suspend",
    entityType: "user",
    entityId: customer._id,
    summary: `${active ? "Reactivated" : "Suspended"} customer ${customer.email}`,
  });

  return customer;
}

export async function addCustomerNoteOrTag(id, { note, tags }, actingUser) {
  const user = await User.findOne({_id:id,role:"customer",status:{$ne:"deleted"}});
  if (!user) throw new AppError("Customer not found", 404, "NOT_FOUND");
  if (note) {
    user.supportNotes.push({
      text: sanitizePlainText(note, 500),
      adminId: actingUser._id,
      adminName: actingUser.name,
    });
  }
  if (Array.isArray(tags)) {
    user.tags = tags.slice(0, 10).map((t) => sanitizePlainText(t, 30)).filter(Boolean);
  }
  await user.save();
  return user;
}

export async function listInventory(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { deletedAt: null };
  if (query.lowStockOnly === "true") {
    filter.$expr = { $lte: [{ $subtract: ["$stock", "$reserved"] }, "$lowStockThreshold"] };
  }
  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(String(query.search).trim().slice(0,100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: regex }, { sku: regex }, { categoryLabel: regex }];
  }

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ stock: 1, name: 1 })
      .skip(skip)
      .limit(limit)
      .select("name slug sku stock reserved lowStockThreshold categoryLabel price isActive status"),
    Product.countDocuments(filter),
  ]);

  return {
    items: items.map((i) => ({
      ...i.toObject(),
      available: Math.max(0, (i.stock || 0) - (i.reserved || 0)),
    })),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function adjustInventory(
  productId,
  { newStock, mode = "set", quantity, reason = "adjustment", note = "" },
  actingUserId,
  req = null
) {
  if (!mongoose.isValidObjectId(productId)) throw new AppError("Invalid product ID", 400, "VALIDATION_ERROR");

  const product = await Product.findById(productId);
  if (!product) throw new AppError("Product not found", 404, "NOT_FOUND");

  const previousStock = product.stock;
  const computedNewStock =
    mode === "delta" ? previousStock + Number(quantity || 0) : Number(newStock);

  if (!Number.isFinite(computedNewStock) || computedNewStock < 0) {
    throw new AppError("Stock cannot be negative", 400, "VALIDATION_ERROR");
  }
  if (computedNewStock < (product.reserved || 0)) {
    throw new AppError(
      `Cannot set stock (${computedNewStock}) below reserved units (${product.reserved})`,
      409,
      "ONHAND_BELOW_RESERVED"
    );
  }

  const delta = computedNewStock - previousStock;
  product.stock = computedNewStock;
  await product.save();

  const movement = await StockMovement.create({
    product: product._id,
    type: delta >= 0 ? "receive" : "adjust",
    delta,
    reservedDelta: 0,
    previousStock,
    newStock: computedNewStock,
    reservedAfter: product.reserved || 0,
    reason,
    note: sanitizePlainText(note, 300),
    refType: "admin",
    actorType: "admin",
    performedBy: actingUserId,
  });

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUserId,
    action: "inventory.adjust",
    entityType: "product",
    entityId: product._id,
    summary: `Adjusted stock for ${product.name}: ${previousStock} -> ${computedNewStock} (${reason})`,
  });

  return { product, movement };
}

export async function listStockMovements(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (query.productId && mongoose.isValidObjectId(query.productId)) {
    filter.product = query.productId;
  }
  const [movements, total] = await Promise.all([
    StockMovement.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("product", "name sku")
      .populate("performedBy", "name email"),
    StockMovement.countDocuments(filter),
  ]);

  return {
    movements,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function listReviewsAdmin(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = { deletedAt: null };
  if (query.status && query.status !== "all") filter.status = query.status;
  if (query.reported === "true") filter.reportCount = { $gte: 1 };
  if (query.rating) filter.rating = Number(query.rating);
  if (query.product) {
    const name = String(query.product).slice(0,100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.product = { $in: await Product.find({name:new RegExp(name,"i")}).distinct("_id") };
  }
  if (query.date) {
    const start = new Date(query.date);
    filter.createdAt = { $gte: start, $lt: new Date(start.getTime()+86400000) };
  }

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("product", "name slug")
      .populate("user", "name email"),
    Review.countDocuments(filter),
  ]);

  return {
    reviews,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function moderateReview(reviewId, { status, rejectionReason = "" }, actingUser, req = null) {
  const review = await Review.findById(reviewId);
  if (!review) throw new AppError("Review not found", 404, "NOT_FOUND");
  if (!["approved", "rejected"].includes(status)) {
    throw new AppError("Invalid moderation status", 400, "VALIDATION_ERROR");
  }
  if (status === "rejected" && String(rejectionReason).trim().length < 5) {
    throw new AppError("Rejection reason (min 5 chars) is required", 400, "VALIDATION_ERROR");
  }

  review.status = status;
  review.rejectionReason = status === "rejected" ? sanitizePlainText(rejectionReason, 300) : "";
  review.moderatedBy = actingUser._id;
  review.moderatedAt = new Date();
  await review.save();

  const summary = await recalculateProductRating(review.product);

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: `review.${status}`,
    entityType: "review",
    entityId: review._id,
    summary: `${status} review ${review._id}`,
  });

  return { review, summary };
}

export async function dismissReviewReports(reviewId, actingUser, req = null) {
  const review = await Review.findByIdAndUpdate(
    reviewId,
    { reports: [], reportCount: 0 },
    { new: true }
  );
  if (!review) throw new AppError("Review not found", 404, "NOT_FOUND");
  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: "review.dismiss_reports",
    entityType: "review",
    entityId: review._id,
    summary: `Dismissed reports on review ${review._id}`,
  });
  return review;
}

export async function getSettingsGroup(group) {
  const doc = await Setting.findOne({ group }).lean();
  if (!doc) throw new AppError("Settings group not found", 404, "NOT_FOUND");
  if (group === "store") {
    const {displayName,supportEmail,supportPhone,workingHours}=doc.values;
    doc.values={displayName,supportEmail,supportPhone,workingHours};
  }
  if (group === "shipping") {
    doc.values = { flatFee: doc.values.flatFee ?? 9900, freeShippingThreshold: doc.values.freeShippingThreshold ?? 149900 };
  }
  if (group === "payment") {
    delete doc.values.keySecret;
    delete doc.values.webhookSecret;
    doc.values = {
      ...(doc.values || {}),
      keySecretMasked: process.env.RAZORPAY_KEY_SECRET ? "****" : "",
      webhookSecretMasked: process.env.RAZORPAY_WEBHOOK_SECRET ? "****" : "",
    };
  }
  if (group === "notifications") {
    delete doc.values.emailPass;
    doc.values = {
      ...(doc.values || {}),
      emailPassMasked: process.env.EMAIL_PASS ? "****" : "",
    };
  }
  return doc;
}

export async function updateSettingsGroup(group, values, actingUser, req = null) {
  if(!Setting.schema.path("group").enumValues.includes(group))throw new AppError("Unknown settings group",400);
  if (group === "shipping") {
    for (const [key, amount] of Object.entries(values || {})) {
      if (!["flatFee", "freeShippingThreshold"].includes(key) || !Number.isSafeInteger(amount) || amount < 0 || amount > 100000000)
        throw new AppError("Enter a non-negative shipping amount in whole paise", 400);
    }
  }
  if(group==="shippingZones" && values.zones!==undefined){
    if(!Array.isArray(values.zones)||!values.zones.length)throw new AppError("Zones required",400);
    const prefixes=new Set();
    for(const zone of values.zones){
      if(!Array.isArray(zone.pincodePrefixes)||!Number.isSafeInteger(zone.baseFee)||zone.baseFee<0)
        throw new AppError("Invalid shipping zone",400);
      for(const prefix of zone.pincodePrefixes){
        if(!/^[1-9][0-9]$/.test(prefix)||prefixes.has(prefix))throw new AppError("Invalid or overlapping pincode prefix",409);
        prefixes.add(prefix);
      }
    }
  }
  const existing = await Setting.findOne({ group });
  const before = existing?.values || null;
  const sanitized = { ...(values || {}) };
  // Never persist gateway/SMTP secrets inside settings documents
  delete sanitized.keySecret;
  delete sanitized.webhookSecret;
  delete sanitized.emailPass;

  const updated = await Setting.findOneAndUpdate(
    { group },
    {
      group,
      values: { ...(before || {}), ...sanitized },
      $inc: { version: 1 },
      updatedBy: actingUser._id,
    },
    { upsert: true, new: true }
  );

  await recordAuditLog({
    req,
    actorType: "admin",
    actorId: actingUser._id,
    action: "settings.update",
    entityType: "setting",
    entityId: updated._id,
    summary: `Updated settings group '${group}'`,
    before,
    after: updated.values,
  });

  return updated;
}

export async function getSalesReport(query = {}) {
  const { start, end } = getDateWindow(query.range, query.start, query.end);
  const rows = await Order.aggregate([
    {
      $match: {
        createdAt: { $gte: start, $lte: end },
        paymentStatus: {$in:["paid","partially_refunded","refunded"]},
        status: { $in: ["confirmed", "processing", "packed", "shipped", "delivered"] },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        orders: { $sum: 1 },
        grossSales: { $sum: "$subtotal" },
        discounts: { $sum: "$discountAmount" },
        shipping: { $sum: "$shippingFee" },
        netRevenue: { $sum: "$totalAmount" },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const reconciliation = await runPaymentReconciliation();
  return { rows, reconciliation };
}
