import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import AppError from "../utils/AppError.js";
import { parsePagination } from "../utils/pagination.js";

function toSlug(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveSort(sortParam) {
  switch (sortParam) {
    case "best-sellers":
      return { isBestSeller: -1, reviewCount: -1 };
    case "newest":
      return { createdAt: -1 };
    case "price-asc":
      return { price: 1 };
    case "price-desc":
      return { price: -1 };
    case "rating":
      return { rating: -1, reviewCount: -1 };
    case "featured":
    default:
      return { isFeatured: -1, reviewCount: -1, createdAt: -1 };
  }
}

export async function listProducts(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 50 });

  const filter = query.includeInactive === "true" ? {} : { isActive: true };
  if (query.category && query.category !== "all") {
    filter.category = String(query.category).toLowerCase().trim();
  }
  if (query.skillLevel && query.skillLevel !== "all") {
    filter.skillLevel = String(query.skillLevel).toLowerCase().trim();
  }
  if (query.featured === "true") filter.isFeatured = true;
  if (query.bestSeller === "true") filter.isBestSeller = true;
  if (query.newArrival === "true") filter.isNewArrival = true;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = Number(query.minPrice);
    if (query.maxPrice !== undefined) filter.price.$lte = Number(query.maxPrice);
  }

  if (query.search && String(query.search).trim()) {
    const regex = new RegExp(String(query.search).trim(), "i");
    filter.$or = [
      { name: regex },
      { description: regex },
      { categoryLabel: regex },
      { kitContents: regex },
    ];
  }

  const sort = resolveSort(query.sort);
  const [products, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getProductBySlugOrId(identifier) {
  const query = mongoose.isValidObjectId(identifier)
    ? { _id: identifier, isActive: true }
    : { slug: String(identifier).toLowerCase(), isActive: true };

  const product = await Product.findOne(query);
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  return product;
}

export async function createProduct(payload) {
  const slug = payload.slug ? toSlug(payload.slug) : toSlug(payload.name);
  const categorySlug = String(payload.category).toLowerCase().trim();
  const categoryDoc = await Category.findOne({ slug: categorySlug });

  return Product.create({
    ...payload,
    slug,
    category: categorySlug,
    categoryRef: categoryDoc?._id,
    categoryLabel: payload.categoryLabel || categoryDoc?.shortName || categorySlug,
  });
}

export async function updateProduct(id, payload) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid product ID", 400);
  }
  const updates = { ...payload };
  if (updates.slug) updates.slug = toSlug(updates.slug);
  if (updates.category) {
    updates.category = String(updates.category).toLowerCase().trim();
    const categoryDoc = await Category.findOne({ slug: updates.category });
    if (categoryDoc) {
      updates.categoryRef = categoryDoc._id;
      if (!updates.categoryLabel) updates.categoryLabel = categoryDoc.shortName;
    }
  }

  const product = await Product.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  return product;
}

export async function deleteProduct(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid product ID", 400);
  }
  const product = await Product.findByIdAndDelete(id);
  if (!product) {
    throw new AppError("Product not found", 404);
  }
  return product;
}
