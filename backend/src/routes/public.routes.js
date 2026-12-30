import { Router } from "express";
import * as cmsService from "../services/cms.service.js";
import * as cmsExt from "../services/cmsExtended.service.js";
import * as shippingService from "../services/shipping.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createRateLimiter } from "../middleware/rateLimit.middleware.js";
import { optionalAuthenticate } from "../middleware/auth.middleware.js";

const router = Router();
router.use("/cms", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.get("/shipping/rates", asyncHandler(async (_req, res) => {
  const { flatFee, globalThreshold } = await shippingService.getShippingConfig();
  res.json({ success: true, data: { flatFee, freeShippingThreshold: globalThreshold } });
}));
const contactLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 5 });

router.get(
  "/shipping/serviceability",
  asyncHandler(async (req, res) => {
    const data = await shippingService.checkPincodeServiceability(req.query.pincode);
    res.json({ success: true, data });
  })
);

router.get(
  "/search/suggestions",
  asyncHandler(async (req, res) => {
    const data = await cmsService.getSearchSuggestions(req.query.q);
    res.json({ success: true, data });
  })
);

router.get(
  "/cms/home",
  asyncHandler(async (_req, res) => {
    const data = await cmsService.getHomeContent();
    res.json({ success: true, data });
  })
);

router.get(
  "/cms/pages/:slug",
  asyncHandler(async (req, res) => {
    const data = await cmsService.getPublishedPage(req.params.slug);
    res.json({ success: true, data });
  })
);

router.get(
  "/cms/faqs",
  asyncHandler(async (req, res) => {
    const data = await cmsService.listPublicFaqs(req.query.group);
    res.json({ success: true, data });
  })
);

router.post(
  "/contact",
  contactLimiter,
  optionalAuthenticate,
  asyncHandler(async (req, res) => {
    const data = await cmsService.submitContactMessage(req.body, req);
    res.status(201).json({
      success: true,
      message: `Message received. Reference number: ${data.referenceNumber}`,
      data: { referenceNumber: data.referenceNumber },
    });
  })
);

router.post(
  "/newsletter/subscribe",
  asyncHandler(async (req, res) => {
    const data = await cmsService.subscribeNewsletter(req.body.email);
    res.json({ success: true, message: "Subscribed to Hunarloom studio updates.", data });
  })
);

// ---------- Extended Public CMS Endpoints ----------
router.get("/cms/blogs", asyncHandler(async (req, res) => {
  const data = await cmsExt.listPublicBlogs(req.query);
  res.json({ success: true, data });
}));

router.get("/cms/blogs/:slug", asyncHandler(async (req, res) => {
  const data = await cmsExt.getPublicBlogBySlug(req.params.slug);
  res.json({ success: true, data });
}));

router.get("/cms/jobs", asyncHandler(async (_req, res) => {
  const data = await cmsExt.listPublicJobs();
  res.json({ success: true, data });
}));

router.post(
  "/careers/apply",
  contactLimiter,
  asyncHandler(async (req, res) => {
    const data = await cmsExt.submitJobApplication(req.body, req);
    res.status(201).json({
      success: true,
      message: `Application received. Reference: ${data.referenceNumber}`,
      data,
    });
  })
);

router.get("/cms/partners", asyncHandler(async (_req, res) => {
  const data = await cmsExt.listPublicPartners();
  res.json({ success: true, data });
}));

router.get("/cms/testimonials", asyncHandler(async (req, res) => {
  const data = await cmsExt.listPublicTestimonials({ featuredOnly: req.query.featured === "true" });
  res.json({ success: true, data });
}));

router.get("/cms/settings/:group", asyncHandler(async (req, res) => {
  const data = await cmsExt.getCmsGroup(req.params.group);
  res.json({ success: true, data });
}));

export default router;
