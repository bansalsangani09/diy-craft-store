import * as adminService from "../services/admin.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getOverview = asyncHandler(async (_req, res) => {
  const data = await adminService.getDashboardOverview();
  res.json({ success: true, data });
});

export const listOrders = asyncHandler(async (req, res) => {
  const result = await adminService.listOrders(req.query);
  res.json({ success: true, data: result.orders, pagination: result.pagination });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await adminService.getOrderById(req.params.id);
  res.json({ success: true, data: order });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await adminService.updateOrderStatus(req.params.id, req.body);
  res.json({ success: true, data: order });
});

export const listCustomers = asyncHandler(async (req, res) => {
  const result = await adminService.listCustomers(req.query);
  res.json({ success: true, data: result.customers, pagination: result.pagination });
});

export const getCustomer = asyncHandler(async (req, res) => {
  const data = await adminService.getCustomerProfile(req.params.id);
  res.json({ success: true, data });
});

export const toggleCustomerBlock = asyncHandler(async (req, res) => {
  const customer = await adminService.toggleCustomerBlock(req.params.id, req.body.isActive);
  res.json({ success: true, data: customer });
});

export const listInventory = asyncHandler(async (req, res) => {
  const result = await adminService.listInventory(req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});

export const adjustInventory = asyncHandler(async (req, res) => {
  const result = await adminService.adjustInventory(
    req.params.productId,
    req.body,
    req.user._id
  );
  res.json({ success: true, data: result });
});

export const listStockMovements = asyncHandler(async (req, res) => {
  const result = await adminService.listStockMovements(req.query);
  res.json({ success: true, data: result.movements, pagination: result.pagination });
});
