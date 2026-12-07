import * as orderService from "../services/order.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.user, req.body);
  res.status(201).json({ success: true, data: order });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.listMyOrders(req.user._id);
  res.json({ success: true, data: orders });
});

export const getMyOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getMyOrderByNumber(req.user._id, req.params.orderNumber);
  res.json({ success: true, data: order });
});
