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
    case "best_selling":
      return { isBestSeller: -1, soldCount: -1, reviewCount: -1, _id: 1 };
    case "newest":
      return { publishedAt: -1, createdAt: -1, _id: 1 };
    case "price-asc":
    case "price_asc":
      return { price: 1, _id: 1 };
    case "price-desc":
    case "price_desc":
      return { price: -1, _id: 1 };
    case "rating":
    case "best_rated":
      return { rating: -1, reviewCount: -1, _id: 1 };
    case "featured":
    default:
      return { isFeatured: -1, reviewCount: -1, createdAt: -1, _id: 1 };
  }
}

export async function listProducts(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 100 });

  const includeInactive = query.includeInactive === "true";
  const filter = includeInactive
    ? { deletedAt: null }
    : { isActive: true, status: "published", deletedAt: null };

  if (query.status && includeInactive && query.status !== "all") {
    filter.status = query.status;
  }
  if (query.type && query.type !== "all") {
    filter.type = query.type;
  }
  if (query.category && query.category !== "all") {
    const cats = String(query.category)
      .split(",")
      .map((c) => c.toLowerCase().trim())
      .filter(Boolean);
    filter.category = cats.length > 1 ? { $in: cats } : cats[0];
  }
  if (query.skillLevel && query.skillLevel !== "all") {
    filter.skillLevel = String(query.skillLevel).toLowerCase().trim();
  }
  if (query.participants) {
    filter.participants = { $gte: Number(query.participants) };
  }
  if (query.time === "short") {
    filter.estimatedTimeMinutes = { $lte: 60 };
  } else if (query.time === "medium") {
    filter.estimatedTimeMinutes = { $gt: 60, $lte: 180 };
  } else if (query.time === "long") {
    filter.estimatedTimeMinutes = { $gt: 180 };
  }
  if (query.minRating) {
    filter.rating = { $gte: Number(query.minRating) };
  }
  if (query.inStock === "true") {
    filter.$expr = { $gt: [{ $subtract: ["$stock", "$reserved"] }, 0] };
  }
  if (query.tag) {
    filter.tags = String(query.tag).toLowerCase().trim();
  }
  if (query.featured === "true") filter.isFeatured = true;
  if (query.bestSeller === "true") filter.isBestSeller = true;
  if (query.newArrival === "true") filter.isNewArrival = true;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const min = query.minPrice !== undefined ? Number(query.minPrice) : 0;
    const max = query.maxPrice !== undefined ? Number(query.maxPrice) : Number.MAX_SAFE_INTEGER;
    if (min > max) {
      throw new AppError("minPrice cannot exceed maxPrice", 400, "VALIDATION_ERROR");
    }
    filter.price = {
      ...(query.minPrice !== undefined ? { $gte: min } : {}),
      ...(query.maxPrice !== undefined ? { $lte: max } : {}),
    };
  }

  const searchTerm = query.search || query.q;
  if (searchTerm && String(searchTerm).trim()) {
    const clean = String(searchTerm).trim().slice(0, 100);
    const regex = new RegExp(clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { name: regex },
      { description: regex },
      { categoryLabel: regex },
      { sku: regex },
      { tags: regex },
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

export async function getProductBySlugOrId(identifier, allowDraft = false) {
  const baseFilter = allowDraft
    ? { deletedAt: null }
    : { isActive: true, status: "published", deletedAt: null };

  const query = mongoose.isValidObjectId(identifier)
    ? { ...baseFilter, _id: identifier }
    : { ...baseFilter, slug: String(identifier).toLowerCase() };

  const product = await Product.findOne(query).populate("bundleItems.productId", "name slug price salePrice images stock reserved");
  if (!product) {
    throw new AppError("Product not found", 404, "NOT_FOUND");
  }
  return product;
}

export async function getRelatedProducts(slug, limit = 4) {
  const current = await Product.findOne({ slug: String(slug).toLowerCase() });
  if (!current) throw new AppError("Product not found", 404, "NOT_FOUND");

  const sameCat = await Product.find({
    _id: { $ne: current._id },
    category: current.category,
    isActive: true,
    status: "published",
    deletedAt: null,
  }).limit(limit);

  if (sameCat.length >= limit) return sameCat;

  const extra = await Product.find({
    _id: { $nin: [current._id, ...sameCat.map((p) => p._id)] },
    isActive: true,
    status: "published",
    deletedAt: null,
  }).limit(limit - sameCat.length);

  return [...sameCat, ...extra];
}

export function validatePublishChecklist(product) {
  const failures = [];
  if (!product.name || product.name.length < 3) failures.push("Title is required (min 3 chars)");
  if (!product.category) failures.push("Primary category is required");
  if (!product.images || product.images.length === 0) failures.push("At least one image is required");
  if (!product.price || product.price <= 0) failures.push("Price must be greater than 0");
  if (!product.description || product.description.length < 10) failures.push("Description is required");
  if (["candle-making", "tufting"].includes(product.category) && !product.safetyNotes) {
    failures.push("Safety notes are mandatory for Candle-Making and Tufting kits");
  }
  return failures;
}

function validateInventory(payload) {
  for(const field of ["stock","price"]) {
    if(payload[field] !== undefined && (!Number.isSafeInteger(payload[field]) || payload[field] < 0))
      throw new AppError("Use whole units and prices in paise",400);
  }
  delete payload.reserved;
  if (!payload.variants) return;
  const seen = new Set();
  for(const v of payload.variants) {
    if(!v.value?.trim() || seen.has(v.value.trim()) || !Number.isSafeInteger(v.stock) || v.stock<0 ||
        !Number.isSafeInteger(v.priceDelta ?? 0)) throw new AppError("Use unique options, whole stock and price adjustments in paise",400);
    seen.add(v.value.trim());
    v.reserved=0;
  }
}

export async function createProduct(payload) {
  validateInventory(payload);
  const slug = payload.slug ? toSlug(payload.slug) : `${toSlug(payload.name)}-${Date.now().toString(36).slice(-4)}`;
  const categorySlug = toSlug(payload.category);
  const categoryDoc = await Category.findOne({ slug: categorySlug, deletedAt: null });
  if (!categoryDoc) throw new AppError("Category not found", 404, "NOT_FOUND");

  const status = payload.status || (payload.isActive === false ? "draft" : "published");
  const isActive = status === "published";

  return Product.create({
    ...payload,
    slug,
    category: categorySlug,
    categoryRef: categoryDoc?._id,
    categoryIds: categoryDoc?._id ? [categoryDoc._id] : [],
    categoryLabel: payload.categoryLabel || categoryDoc?.shortName || categorySlug,
    status,
    isActive,
    publishedAt: status === "published" ? new Date() : null,
  });
}

export async function updateProduct(id, payload) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid product ID", 400, "VALIDATION_ERROR");
  }
  const updates = { ...payload };
  validateInventory(updates);
  if (updates.slug) updates.slug = toSlug(updates.slug);
  if (updates.status) {
    updates.isActive = updates.status === "published";
    if (updates.status === "published") updates.publishedAt = new Date();
  } else if (updates.isActive !== undefined) {
    updates.status = updates.isActive ? "published" : "draft";
  }

  if (updates.category) {
    updates.category = toSlug(updates.category);
    const categoryDoc = await Category.findOne({ slug: updates.category, deletedAt: null });
    if (!categoryDoc) throw new AppError("Category not found", 404, "NOT_FOUND");
    const current = await Product.findById(id).select("categoryIds categoryRef");
    if (!current) throw new AppError("Product not found", 404, "NOT_FOUND");
    const secondary = updates.categoryIds ?? current.categoryIds.filter(ref => !ref.equals(current.categoryRef));
    updates.categoryIds = [...new Set([String(categoryDoc._id), ...secondary.map(String)])];
    if (categoryDoc) {
      updates.categoryRef = categoryDoc._id;
      if (!updates.categoryLabel) updates.categoryLabel = categoryDoc.shortName;
    }
  }

  const filter = {_id:id};
  if (updates.stock !== undefined) filter.reserved = {$lte:updates.stock};
  if (updates.variants) {
    const current = await Product.findById(id);
    if (!current) throw new AppError("Product not found",404);
    if (current.reserved) {
      const normalized = variants => variants.map(v=>[v.name,v.value,v.stock,v.priceDelta,v.isActive!==false,v.sku||""]);
      if (JSON.stringify(normalized(current.variants)) !== JSON.stringify(normalized(updates.variants)))
        throw new AppError("Options cannot change while stock is reserved",409);
      delete updates.variants;
    } else filter.reserved=0;
  }
  const product = await Product.findOneAndUpdate(filter, {$set:updates}, {
    new: true,
    runValidators: true,
  });
  if (!product) throw new AppError("Product unavailable or stock reserved",409);
  return product;
}

export async function publishProduct(id) {
  const product = await Product.findById(id);
  if (!product) throw new AppError("Product not found", 404, "NOT_FOUND");
  const failures = validatePublishChecklist(product);
  if (failures.length > 0) {
    throw new AppError("Publish checklist failed", 422, "PUBLISH_CHECKLIST_FAILED", failures);
  }
  product.status = "published";
  product.isActive = true;
  if (!product.publishedAt) product.publishedAt = new Date();
  await product.save();
  return product;
}

export async function archiveProduct(id) {
  const activeBundles = await Product.find({
    type: "bundle",
    status: "published",
    "bundleItems.productId": id,
  }).select("name slug");

  if (activeBundles.length > 0) {
    throw new AppError(
      `Product is used in active bundle(s): ${activeBundles.map((b) => b.name).join(", ")}`,
      409,
      "CONFLICT"
    );
  }

  const product = await Product.findByIdAndUpdate(
    id,
    { status: "archived", isActive: false, deletedAt: new Date() },
    { new: true }
  );
  if (!product) throw new AppError("Product not found", 404, "NOT_FOUND");
  return product;
}

export async function deleteProduct(id) {
  return archiveProduct(id);
}
