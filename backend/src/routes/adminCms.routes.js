import { Router } from "express";
import { authenticate, requirePermission } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as cmsExt from "../services/cmsExtended.service.js";

const router = Router();
router.use(authenticate, (_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

// Blogs
router.get("/blogs", requirePermission("content:view"), asyncHandler(async (req, res) => {
  const data = await cmsExt.listAdminBlogs(req.query);
  res.json({ success: true, data });
}));
router.post("/blogs", requirePermission("content:create"), asyncHandler(async (req, res) => {
  const data = await cmsExt.saveAdminBlog(null, req.body, req.user, req);
  res.status(201).json({ success: true, data });
}));
router.patch("/blogs/:id", requirePermission("content:update"), asyncHandler(async (req, res) => {
  const data = await cmsExt.saveAdminBlog(req.params.id, req.body, req.user, req);
  res.json({ success: true, data });
}));
router.delete("/blogs/:id", requirePermission("content:delete"), asyncHandler(async (req, res) => {
  const data = await cmsExt.deleteAdminBlog(req.params.id, req.user, req);
  res.json({ success: true, data });
}));

// Careers & Job Applications
router.get("/jobs", requirePermission("career:view"), asyncHandler(async (_req, res) => {
  const data = await cmsExt.listAdminJobs();
  res.json({ success: true, data });
}));
router.post("/jobs", requirePermission("career:manage"), asyncHandler(async (req, res) => {
  const data = await cmsExt.saveAdminJob(null, req.body, req.user, req);
  res.status(201).json({ success: true, data });
}));
router.patch("/jobs/:id", requirePermission("career:manage"), asyncHandler(async (req, res) => {
  const data = await cmsExt.saveAdminJob(req.params.id, req.body, req.user, req);
  res.json({ success: true, data });
}));
router.delete("/jobs/:id", requirePermission("career:manage"), asyncHandler(async (req, res) => {
  const data = await cmsExt.deleteAdminJob(req.params.id, req.user, req);
  res.json({ success: true, data });
}));
router.get("/applications", requirePermission("career:view"), asyncHandler(async (req, res) => {
  const data = await cmsExt.listAdminApplications(req.query);
  res.json({ success: true, data });
}));
router.patch("/applications/:id", requirePermission("career:manage"), asyncHandler(async (req, res) => {
  const data = await cmsExt.updateAdminApplication(req.params.id, req.body, req.user, req);
  res.json({ success: true, data });
}));

// Contact Enquiries
router.get("/enquiries", requirePermission("enquiry:view"), asyncHandler(async (req, res) => {
  const data = await cmsExt.listAdminEnquiries(req.query);
  res.json({ success: true, data });
}));
router.patch("/enquiries/:id", requirePermission("enquiry:manage"), asyncHandler(async (req, res) => {
  const data = await cmsExt.updateAdminEnquiry(req.params.id, req.body, req.user, req);
  res.json({ success: true, data });
}));

// Partners / Clients
router.get("/partners", requirePermission("content:view"), asyncHandler(async (_req, res) => {
  const data = await cmsExt.listAdminPartners();
  res.json({ success: true, data });
}));
router.post("/partners", requirePermission("content:create"), asyncHandler(async (req, res) => {
  const data = await cmsExt.saveAdminPartner(null, req.body, req.user, req);
  res.status(201).json({ success: true, data });
}));
router.patch("/partners/:id", requirePermission("content:update"), asyncHandler(async (req, res) => {
  const data = await cmsExt.saveAdminPartner(req.params.id, req.body, req.user, req);
  res.json({ success: true, data });
}));
router.delete("/partners/:id", requirePermission("content:delete"), asyncHandler(async (req, res) => {
  const data = await cmsExt.deleteAdminPartner(req.params.id, req.user, req);
  res.json({ success: true, data });
}));

// Testimonials
router.get("/testimonials", requirePermission("content:view"), asyncHandler(async (_req, res) => {
  const data = await cmsExt.listAdminTestimonials();
  res.json({ success: true, data });
}));
router.post("/testimonials", requirePermission("content:create"), asyncHandler(async (req, res) => {
  const data = await cmsExt.saveAdminTestimonial(null, req.body, req.user, req);
  res.status(201).json({ success: true, data });
}));
router.patch("/testimonials/:id", requirePermission("content:update"), asyncHandler(async (req, res) => {
  const data = await cmsExt.saveAdminTestimonial(req.params.id, req.body, req.user, req);
  res.json({ success: true, data });
}));
router.delete("/testimonials/:id", requirePermission("content:delete"), asyncHandler(async (req, res) => {
  const data = await cmsExt.deleteAdminTestimonial(req.params.id, req.user, req);
  res.json({ success: true, data });
}));

// Media Library & Private Resume Download
router.get("/media", requirePermission("media:view"), asyncHandler(async (req, res) => {
  const data = await cmsExt.listAdminMedia(req.query);
  res.json({
    success: true,
    data,
    cloudinaryConfigured: cmsExt.isCloudinaryConfigured(),
  });
}));
router.post("/media", requirePermission("media:manage"), asyncHandler(async (req, res) => {
  const data = await cmsExt.createAdminMedia(req.body, req.user, req);
  res.status(201).json({ success: true, data });
}));
router.patch("/media/:id", requirePermission("media:manage"), asyncHandler(async (req, res) => {
  const data = await cmsExt.updateAdminMedia(req.params.id, req.body, req.user, req);
  res.json({ success: true, data });
}));
router.delete("/media/:id", requirePermission("media:manage"), asyncHandler(async (req, res) => {
  const data = await cmsExt.deleteAdminMedia(req.params.id, req.user, req);
  res.json({ success: true, data });
}));
router.get("/media/:id/download", requirePermission("career:view"), asyncHandler(async (req, res) => {
  const asset = await cmsExt.getPrivateResumeForAdmin(req.params.id, req.user, req);
  const buffer = Buffer.from(asset.dataBase64, "base64");
  res.set("Cache-Control", "private, no-store");
  res.attachment(String(asset.originalName || "resume.pdf").replace(/[\x00-\x1f\x7f]/g, "_"));
  res.set("Content-Type", asset.mimeType || "application/octet-stream");
  res.send(buffer);
}));

// CMS Structured Settings (about, navigation, seo, homepage, store)
router.get("/cms-settings/:group", requirePermission("content:view", "settings:view"), asyncHandler(async (req, res) => {
  const data = await cmsExt.getCmsGroup(req.params.group, { includeDraft: true });
  res.json({ success: true, data });
}));
router.patch("/cms-settings/:group", requirePermission("content:update", "settings:update"), asyncHandler(async (req, res) => {
  const data = await cmsExt.saveCmsSettingGroup(req.params.group, req.body, req.user, req);
  res.json({ success: true, data });
}));

export default router;
