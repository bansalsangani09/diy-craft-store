import mongoose from "mongoose";
import Review from "../models/Review.js";
import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";
import { parsePagination } from "../utils/pagination.js";

async function recalculateProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    {
      $group: {
        _id: "$product",
        avgRating: { $avg: "$rating" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const rating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const reviewCount = stats[0] ? stats[0].reviewCount : 0;

  await Product.findByIdAndUpdate(productId, { rating, reviewCount });
  return { rating, reviewCount };
}

export async function listProductReviews(productId, query = {}) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400);
  }

  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 50 });

  const [reviews, total] = await Promise.all([
    Review.find({ product: productId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments({ product: productId }),
  ]);

  return {
    reviews,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function upsertReview(productId, user, payload) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400);
  }

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new AppError("Product not found", 404);
  }

  const review = await Review.findOneAndUpdate(
    { product: product._id, user: user._id },
    {
      product: product._id,
      user: user._id,
      authorName: user.name,
      rating: payload.rating,
      title: payload.title || "",
      comment: payload.comment.trim(),
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const summary = await recalculateProductRating(product._id);
  return { review, summary };
}

export async function deleteReview(reviewId, user) {
  if (!mongoose.isValidObjectId(reviewId)) {
    throw new AppError("Invalid review ID", 400);
  }

  const review = await Review.findById(reviewId);
  if (!review) {
    throw new AppError("Review not found", 404);
  }

  if (review.user.toString() !== user._id.toString() && user.role !== "admin") {
    throw new AppError("You do not have permission to delete this review", 403);
  }

  const productId = review.product;
  await review.deleteOne();
  const summary = await recalculateProductRating(productId);
  return { summary };
}
