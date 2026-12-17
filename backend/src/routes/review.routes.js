import { Router } from "express";
import * as reviewService from "../services/review.service.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await reviewService.listMyReviews(req.user._id);
    res.json({ success: true, data });
  })
);

router.get(
  "/product/:productId",
  asyncHandler(async (req, res) => {
    const result = await reviewService.listProductReviews(req.params.productId, req.query);
    res.json({ success: true, data: result.reviews, pagination: result.pagination });
  })
);

router.post(
  "/product/:productId",
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await reviewService.createOrUpdateReview(req.params.productId, req.user, req.body);
    res.status(201).json({ success: true, data });
  })
);

router.post(
  "/:id/helpful",
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await reviewService.markReviewHelpful(req.params.id, req.user._id);
    res.json({ success: true, data });
  })
);

router.post(
  "/:id/report",
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await reviewService.reportReview(req.params.id, req.user._id, req.body.reason);
    res.json({ success: true, data });
  })
);

router.delete(
  "/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const result = await reviewService.deleteReview(req.params.id, req.user);
    res.json({ success: true, data: result, message: "Review deleted" });
  })
);

export default router;
