import * as adminService from "../services/admin.service.js";
import * as couponService from "../services/coupon.service.js";
import * as cmsService from "../services/cms.service.js";
import * as productService from "../services/product.service.js";
import * as paymentService from "../services/payment.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getOverview = asyncHandler(async (req, res) => {
  const data = await adminService.getDashboardOverview(req.query);
  res.json({ success: true, data });
});

export const listOrders = asyncHandler(async (req, res) => {
  const result = await adminService.listOrders(req.query);
  res.json({ success: true, data: result.orders, pagination: result.pagination });
});

export const getOrder = asyncHandler(async (req, res) => {
  const data = await adminService.getOrderById(req.params.id);
  res.json({ success: true, data });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await adminService.updateOrderStatus(req.params.id, req.body, req.user, req);
  res.json({ success: true, data: order });
});

export const addOrderNote = asyncHandler(async (req, res) => {
  const order = await adminService.addOrderNote(req.params.id, req.body.text, req.user, req);
  res.status(201).json({ success: true, data: order });
});

export const createOrderShipment = asyncHandler(async (req, res) => {
  const data = await adminService.createShipmentForOrder(req.params.id, req.body, req.user, req);
  res.status(201).json({ success: true, data });
});

export const listShipments = asyncHandler(async (req, res) => {
  const result = await adminService.listShipments(req.query);
  res.json({ success: true, data: result.shipments, pagination: result.pagination });
});

export const updateShipment = asyncHandler(async (req, res) => {
  const shipment = await adminService.updateShipmentStatus(req.params.id, req.body, req.user, req);
  res.json({ success: true, data: shipment });
});

export const listRefunds = asyncHandler(async (req, res) => {
  const result = await adminService.listRefunds(req.query);
  res.json({ success: true, data: result.refunds, pagination: result.pagination });
});

export const decideRefund = asyncHandler(async (req, res) => {
  const refund = await adminService.decideRefund(req.params.id, req.body, req.user, req);
  res.json({ success: true, data: refund });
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
  const customer = await adminService.toggleCustomerBlock(
    req.params.id,
    req.body.isActive,
    req.body.reason,
    req.user,
    req
  );
  res.json({ success: true, data: customer });
});

export const updateCustomerMeta = asyncHandler(async (req, res) => {
  const customer = await adminService.addCustomerNoteOrTag(req.params.id, req.body, req.user);
  res.json({ success: true, data: customer });
});

export const listInventory = asyncHandler(async (req, res) => {
  const result = await adminService.listInventory(req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});

export const adjustInventory = asyncHandler(async (req, res) => {
  const result = await adminService.adjustInventory(req.params.productId, req.body, req.user._id, req);
  res.json({ success: true, data: result });
});

export const listStockMovements = asyncHandler(async (req, res) => {
  const result = await adminService.listStockMovements(req.query);
  res.json({ success: true, data: result.movements, pagination: result.pagination });
});

export const publishProduct = asyncHandler(async (req, res) => {
  const product = await productService.publishProduct(req.params.id);
  res.json({ success: true, data: product });
});

export const listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await couponService.listCouponsAdmin();
  res.json({ success: true, data: coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await couponService.createCouponAdmin(req.body);
  res.status(201).json({ success: true, data: coupon });
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await couponService.updateCouponAdmin(req.params.id, req.body);
  res.json({ success: true, data: coupon });
});

export const toggleCoupon = asyncHandler(async (req, res) => {
  const coupon = await couponService.toggleCouponActive(req.params.id, req.body.isActive);
  res.json({ success: true, data: coupon });
});

export const getCouponRedemptions = asyncHandler(async (req, res) => {
  const data = await couponService.listCouponRedemptions(req.params.id);
  res.json({ success: true, data });
});

export const listReviews = asyncHandler(async (req, res) => {
  const result = await adminService.listReviewsAdmin(req.query);
  res.json({ success: true, data: result.reviews, pagination: result.pagination });
});

export const moderateReview = asyncHandler(async (req, res) => {
  const result = await adminService.moderateReview(req.params.id, req.body, req.user, req);
  res.json({ success: true, data: result });
});

export const dismissReviewReports = asyncHandler(async (req, res) => {
  const review = await adminService.dismissReviewReports(req.params.id, req.user, req);
  res.json({ success: true, data: review });
});

export const listBanners = asyncHandler(async (_req, res) => {
  const data = await cmsService.listAllBanners();
  res.json({ success: true, data });
});

export const saveBanner = asyncHandler(async (req, res) => {
  const data = await cmsService.saveBanner(req.params.id || null, req.body);
  res.status(req.params.id ? 200 : 201).json({ success: true, data });
});

export const deleteBanner = asyncHandler(async (req, res) => {
  await cmsService.deleteBanner(req.params.id);
  res.json({ success: true, message: "Banner deleted" });
});

export const listPages = asyncHandler(async (_req, res) => {
  const data = await cmsService.listAllPages();
  res.json({ success: true, data });
});

export const savePage = asyncHandler(async (req, res) => {
  const data = await cmsService.savePage(req.params.id || null, req.body, req.user._id,
    req.permissions.has("settings:update"));
  res.status(req.params.id ? 200 : 201).json({ success: true, data });
});

export const deletePage = asyncHandler(async (req, res) => {
  await cmsService.deletePage(req.params.id);
  res.json({ success: true, message: "Page deleted" });
});

export const listFaqs = asyncHandler(async (_req, res) => {
  const data = await cmsService.listAllFaqs();
  res.json({ success: true, data });
});

export const saveFaq = asyncHandler(async (req, res) => {
  const data = await cmsService.saveFaq(req.params.id || null, req.body);
  res.status(req.params.id ? 200 : 201).json({ success: true, data });
});

export const deleteFaq = asyncHandler(async (req, res) => {
  await cmsService.deleteFaq(req.params.id);
  res.json({ success: true, message: "FAQ deleted" });
});

export const getSettings = asyncHandler(async (req, res) => {
  const data = await adminService.getSettingsGroup(req.params.group);
  res.json({ success: true, data });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const data = await adminService.updateSettingsGroup(req.params.group, req.body, req.user, req);
  res.json({ success: true, data });
});

export const getReports = asyncHandler(async (req, res) => {
  if(req.query.format==="csv"&&!req.permissions.has("report:export"))return res.status(403).json({success:false,message:"Export permission required"});
  const data = await adminService.getSalesReport(req.query);
  if (req.query.format === "csv") {
    const header = "Date,Orders,GrossSalesINR,DiscountsINR,ShippingINR,NetRevenueINR\n";
    const lines = data.rows
      .map(
        (r) =>
          `${r._id},${r.orders},${(r.grossSales / 100).toFixed(2)},${(r.discounts / 100).toFixed(2)},${(r.shipping / 100).toFixed(2)},${(r.netRevenue / 100).toFixed(2)}`
      )
      .join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="craft-sales-report.csv"');
    return res.send(`\uFEFF${header}${lines}`);
  }
  res.json({ success: true, data });
});

export const runReconciliation = asyncHandler(async (req, res) => {
  const data = await paymentService.runPaymentReconciliation();
  if(req.body?.period)data.gateway=await paymentService.reconcileSandbox(req.body.period);
  res.json({ success: true, data });
});
