import * as reviewService from "../services/review.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listProductReviews = asyncHandler(async (req, res) => {
  const result = await reviewService.listProductReviews(req.params.productId, req.query);
  res.json({ success: true, data: result.reviews, pagination: result.pagination });
});

export const upsertProductReview = asyncHandler(async (req, res) => {
  const result = await reviewService.upsertReview(req.params.productId, req.user, req.body);
  res.status(201).json({ success: true, data: result });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const result = await reviewService.deleteReview(req.params.id, req.user);
  res.json({ success: true, data: result, message: "Review deleted" });
});
