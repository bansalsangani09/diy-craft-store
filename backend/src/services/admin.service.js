import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import StockMovement from "../models/StockMovement.js";
import AppError from "../utils/AppError.js";
import { parsePagination } from "../utils/pagination.js";

export async function getDashboardOverview() {
  const [
    revenueAgg,
    totalOrders,
    pendingOrders,
    totalCustomers,
    totalProducts,
    lowStockProducts,
    recentOrders,
    salesByDay,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { status: { $ne: "cancelled" }, paymentStatus: { $ne: "refunded" } } },
      { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" } } },
    ]),
    Order.countDocuments(),
    Order.countDocuments({ status: "pending" }),
    User.countDocuments({ role: "customer" }),
    Product.countDocuments(),
    Product.find({ $expr: { $lte: ["$stock", "$lowStockThreshold"] } })
      .sort({ stock: 1 })
      .limit(10)
      .select("name slug sku stock lowStockThreshold categoryLabel price"),
    Order.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate("user", "name email")
      .select("orderNumber totalAmount status paymentStatus createdAt user"),
    Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          revenue: { $sum: "$totalAmount" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 14 },
    ]),
  ]);

  return {
    metrics: {
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      totalOrders,
      totalCustomers,
      totalProducts,
      pendingOrders,
      lowStockCount: lowStockProducts.length,
    },
    lowStockProducts,
    recentOrders,
    salesSeries: salesByDay.map((d) => ({
      date: d._id,
      revenue: d.revenue,
      orders: d.orders,
    })),
  };
}

export async function listOrders(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 50 });
  const filter = {};

  if (query.status && query.status !== "all") {
    filter.status = query.status;
  }
  if (query.paymentStatus && query.paymentStatus !== "all") {
    filter.paymentStatus = query.paymentStatus;
  }
  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(String(query.search).trim(), "i");
    filter.$or = [{ orderNumber: regex }, { "shippingAddress.fullName": regex }];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("user", "name email"),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getOrderById(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid order ID", 400);
  }
  const order = await Order.findById(id).populate("user", "name email");
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  return order;
}

export async function updateOrderStatus(id, { status, paymentStatus }) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid order ID", 400);
  }
  const updates = {};
  if (status) updates.status = status;
  if (paymentStatus) updates.paymentStatus = paymentStatus;

  const order = await Order.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).populate("user", "name email");

  if (!order) {
    throw new AppError("Order not found", 404);
  }
  return order;
}

export async function listCustomers(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 50 });
  const filter = { role: "customer" };

  if (query.status === "blocked") filter.isActive = false;
  if (query.status === "active") filter.isActive = true;

  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(String(query.search).trim(), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [customers, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const customerIds = customers.map((c) => c._id);
  const orderStats = await Order.aggregate([
    { $match: { user: { $in: customerIds } } },
    {
      $group: {
        _id: "$user",
        orderCount: { $sum: 1 },
        totalSpent: { $sum: "$totalAmount" },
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
      };
    }),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCustomerProfile(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid customer ID", 400);
  }
  const customer = await User.findById(id).lean();
  if (!customer) {
    throw new AppError("Customer not found", 404);
  }
  const orders = await Order.find({ user: id }).sort({ createdAt: -1 }).limit(20);
  return { customer: { ...customer, id: customer._id }, orders };
}

export async function toggleCustomerBlock(id, isActive) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid customer ID", 400);
  }
  const customer = await User.findByIdAndUpdate(
    id,
    { isActive: Boolean(isActive) },
    { new: true }
  );
  if (!customer) {
    throw new AppError("Customer not found", 404);
  }
  return customer;
}

export async function listInventory(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 50 });
  const filter = {};
  if (query.lowStockOnly === "true") {
    filter.$expr = { $lte: ["$stock", "$lowStockThreshold"] };
  }
  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(String(query.search).trim(), "i");
    filter.$or = [{ name: regex }, { sku: regex }, { categoryLabel: regex }];
  }

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ stock: 1, name: 1 })
      .skip(skip)
      .limit(limit)
      .select("name slug sku stock lowStockThreshold categoryLabel price isActive"),
    Product.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function adjustInventory(productId, { newStock, reason = "adjustment", note = "" }, actingUserId) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400);
  }
  if (typeof newStock !== "number" || newStock < 0) {
    throw new AppError("newStock must be a non-negative number", 400);
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const previousStock = product.stock;
  const delta = newStock - previousStock;
  product.stock = newStock;
  await product.save();

  const movement = await StockMovement.create({
    product: product._id,
    delta,
    previousStock,
    newStock,
    reason,
    note,
    performedBy: actingUserId,
  });

  return { product, movement };
}

export async function listStockMovements(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 50 });
  const [movements, total] = await Promise.all([
    StockMovement.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("product", "name sku")
      .populate("performedBy", "name email"),
    StockMovement.countDocuments(),
  ]);

  return {
    movements,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
