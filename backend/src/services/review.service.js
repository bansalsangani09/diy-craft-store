import mongoose from "mongoose";
import Review from "../models/Review.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import AppError from "../utils/AppError.js";
import { parsePagination } from "../utils/pagination.js";
import { sanitizePlainText } from "../utils/sanitize.js";

export async function recalculateProductRating(productId) {
  const objId = new mongoose.Types.ObjectId(productId);
  const [stats, breakdownAgg] = await Promise.all([
    Review.aggregate([
      { $match: { product: objId, status: "approved", deletedAt: null } },
      { $group: { _id: "$product", avgRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } },
    ]),
    Review.aggregate([
      { $match: { product: objId, status: "approved", deletedAt: null } },
      { $group: { _id: "$rating", count: { $sum: 1 } } },
    ]),
  ]);

  const rating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const reviewCount = stats[0] ? stats[0].reviewCount : 0;
  const ratingBreakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const row of breakdownAgg) {
    if (ratingBreakdown[row._id] !== undefined) ratingBreakdown[row._id] = row.count;
  }

  await Product.findByIdAndUpdate(productId, { rating, reviewCount, ratingBreakdown });
  return { rating, reviewCount, ratingBreakdown };
}

export async function listProductReviews(identifier, query = {}) {
  let productId = identifier;
  if (!mongoose.isValidObjectId(identifier)) {
    const prod = await Product.findOne({ slug: String(identifier).toLowerCase() }).select("_id");
    if (!prod) throw new AppError("Product not found", 404, "NOT_FOUND");
    productId = prod._id;
  }

  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 50 });
  const filter = { product: productId, status: "approved", deletedAt: null };

  const [reviews, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);

  return {
    reviews,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function createOrUpdateReview(productId, user, payload) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new AppError("Invalid product ID", 400, "VALIDATION_ERROR");
  }
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw new AppError("Product not found", 404, "NOT_FOUND");

  const deliveredOrder = await Order.findOne({
    user: user._id,
    status: "delivered",
    "items.product": product._id,
  });

  if (!deliveredOrder) {
    throw new AppError(
      "Only customers with a delivered order containing this kit can submit a review.",
      403,
      "NOT_VERIFIED_PURCHASER"
    );
  }

  const cleanComment = sanitizePlainText(payload.comment || payload.body || "", 1500);
  if (cleanComment.length < 10) {
    throw new AppError("Review must be at least 10 characters", 400, "VALIDATION_ERROR");
  }

  const existing = await Review.findOne({ product: product._id, user: user._id });
  if (existing) {
    throw new AppError("You have already reviewed this product", 409, "REVIEW_EXISTS");
  }

  const review = await Review.create({
    product: product._id,
    user: user._id,
    orderId: deliveredOrder._id,
    authorName: user.name,
    rating: Number(payload.rating),
    title: sanitizePlainText(payload.title || "", 80),
    comment: cleanComment,
    photos: Array.isArray(payload.photos) ? payload.photos.slice(0, 3) : [],
    isVerifiedPurchase: true,
    status: "pending",
  });

  return { review };
}

export async function markReviewHelpful(reviewId, userId) {
  const review = await Review.findById(reviewId);
  if (!review) throw new AppError("Review not found", 404, "NOT_FOUND");

  const already = review.helpfulUserIds.some((id) => id.toString() === userId.toString());
  if (!already) {
    review.helpfulUserIds.push(userId);
    review.helpfulCount = review.helpfulUserIds.length;
    await review.save();
  }
  return review;
}

export async function reportReview(reviewId, userId, reason) {
  const review = await Review.findById(reviewId);
  if (!review) throw new AppError("Review not found", 404, "NOT_FOUND");

  const already = review.reports.some((r) => r.userId.toString() === userId.toString());
  if (!already) {
    review.reports.push({ userId, reason: sanitizePlainText(reason || "Inappropriate", 200) });
    review.reportCount = review.reports.length;
    await review.save();
  }
  return review;
}

export async function listMyReviews(userId) {
  return Review.find({ user: userId, deletedAt: null })
    .sort({ createdAt: -1 })
    .populate("product", "name slug images");
}

export async function deleteReview(reviewId, user) {
  if (!mongoose.isValidObjectId(reviewId)) {
    throw new AppError("Invalid review ID", 400, "VALIDATION_ERROR");
  }
  const review = await Review.findById(reviewId);
  if (!review) throw new AppError("Review not found", 404, "NOT_FOUND");

  if (review.user.toString() !== user._id.toString() && !["admin", "super_admin"].includes(user.role)) {
    throw new AppError("Forbidden", 403, "FORBIDDEN");
  }

  const productId = review.product;
  review.deletedAt = new Date();
  await review.save();
  const summary = await recalculateProductRating(productId);
  return { summary };
}
