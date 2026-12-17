import { Router } from "express";
import {
  addOrderNote,
  adjustInventory,
  createCoupon,
  createOrderShipment,
  decideRefund,
  deleteBanner,
  deleteFaq,
  deletePage,
  dismissReviewReports,
  getCouponRedemptions,
  getCustomer,
  getOrder,
  getOverview,
  getReports,
  getSettings,
  listBanners,
  listCoupons,
  listCustomers,
  listFaqs,
  listInventory,
  listOrders,
  listPages,
  listRefunds,
  listReviews,
  listShipments,
  listStockMovements,
  moderateReview,
  publishProduct,
  runReconciliation,
  saveBanner,
  saveFaq,
  savePage,
  toggleCoupon,
  toggleCustomerBlock,
  updateCoupon,
  updateCustomerMeta,
  updateOrderStatus,
  updateSettings,
  updateShipment,
} from "../controllers/admin.controller.js";
import { authenticate, requirePermission } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate);

// Dashboard (DSH)
router.get("/overview", requirePermission("dashboard:view"), getOverview);
router.get("/dashboard/summary", requirePermission("dashboard:view"), getOverview);

// Products publish (PRD)
router.post("/products/:id/publish", requirePermission("product:publish"), publishProduct);

// Orders, Shipments & Refunds (ORM / SHP)
router.get("/orders", requirePermission("order:view"), listOrders);
router.get("/orders/:id", requirePermission("order:view"), getOrder);
router.patch("/orders/:id/status", requirePermission("order:update"), updateOrderStatus);
router.post("/orders/:id/notes", requirePermission("order:note"), addOrderNote);
router.post("/orders/:id/shipments", requirePermission("shipment:create"), createOrderShipment);

router.get("/shipments", requirePermission("shipment:view"), listShipments);
router.patch("/shipments/:id", requirePermission("shipment:update"), updateShipment);

router.get("/refunds", requirePermission("refund:view"), listRefunds);
router.post("/refunds/:id/decide", requirePermission("refund:approve"), decideRefund);

// Customers (CUS)
router.get("/customers", requirePermission("customer:view"), listCustomers);
router.get("/customers/:id", requirePermission("customer:view"), getCustomer);
router.patch("/customers/:id/block", requirePermission("customer:update"), toggleCustomerBlock);
router.patch("/customers/:id/meta", requirePermission("customer:note", "customer:update"), updateCustomerMeta);

// Inventory (INV)
router.get("/inventory", requirePermission("inventory:view"), listInventory);
router.patch("/inventory/:productId", requirePermission("inventory:adjust"), adjustInventory);
router.get("/inventory/movements", requirePermission("inventory:view"), listStockMovements);

// Coupons (CPA)
router.get("/coupons", requirePermission("coupon:view"), listCoupons);
router.post("/coupons", requirePermission("coupon:create"), createCoupon);
router.patch("/coupons/:id", requirePermission("coupon:update"), updateCoupon);
router.post("/coupons/:id/toggle", requirePermission("coupon:update"), toggleCoupon);
router.get("/coupons/:id/redemptions", requirePermission("coupon:view"), getCouponRedemptions);

// Reviews (RVA)
router.get("/reviews", requirePermission("review:view"), listReviews);
router.patch("/reviews/:id/status", requirePermission("review:moderate"), moderateReview);
router.post("/reviews/:id/dismiss-reports", requirePermission("review:moderate"), dismissReviewReports);

// CMS (CMS)
router.get("/content/banners", requirePermission("content:view"), listBanners);
router.post("/content/banners", requirePermission("content:create"), saveBanner);
router.patch("/content/banners/:id", requirePermission("content:update"), saveBanner);
router.delete("/content/banners/:id", requirePermission("content:delete"), deleteBanner);

router.get("/content/pages", requirePermission("content:view"), listPages);
router.post("/content/pages", requirePermission("content:create"), savePage);
router.patch("/content/pages/:id", requirePermission("content:update"), savePage);
router.delete("/content/pages/:id", requirePermission("content:delete"), deletePage);

router.get("/content/faqs", requirePermission("content:view"), listFaqs);
router.post("/content/faqs", requirePermission("content:create"), saveFaq);
router.patch("/content/faqs/:id", requirePermission("content:update"), saveFaq);
router.delete("/content/faqs/:id", requirePermission("content:delete"), deleteFaq);

// Reports & Reconciliation (RPT)
router.get("/reports/sales", requirePermission("report:view"), getReports);
router.post("/reconciliation/run", requirePermission("report:view"), runReconciliation);

// Settings (SET)
router.get("/settings/:group", requirePermission("settings:view"), getSettings);
router.patch("/settings/:group", requirePermission("settings:update"), updateSettings);

export default router;
