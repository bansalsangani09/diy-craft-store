import mongoose from "mongoose";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import AppError from "../utils/AppError.js";

function toSlug(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function listCategories(query = {}) {
  const filter =
    query.includeInactive === "true"
      ? { deletedAt: null }
      : { isActive: true, deletedAt: null };

  const [categories, counts] = await Promise.all([
    Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true, status: "published", deletedAt: null } },
      { $group: { _id: "$category", kitCount: { $sum: 1 }, minPrice: { $min: "$price" } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id, c]));
  return categories.map((cat) => {
    const stats = countMap.get(cat.slug);
    return {
      ...cat,
      id: cat.slug,
      kitCount: stats?.kitCount ?? 0,
      startingPrice: stats?.minPrice ?? cat.startingPrice ?? 0,
    };
  });
}

export async function getCategoryBySlug(slug) {
  const category = await Category.findOne({
    slug: String(slug).toLowerCase(),
    isActive: true,
    deletedAt: null,
  }).lean();
  if (!category) {
    throw new AppError("Category not found", 404, "NOT_FOUND");
  }
  const children = await Category.find({
    parentId: category._id,
    isActive: true,
    deletedAt: null,
  })
    .sort({ displayOrder: 1 })
    .lean();

  return { ...category, id: category.slug, children };
}

export async function createCategory(payload) {
  const slug = payload.slug ? toSlug(payload.slug) : toSlug(payload.shortName || payload.name);
  let level = 1;
  if (payload.parentId) {
    const parent = await Category.findById(payload.parentId);
    if (!parent) throw new AppError("Parent category not found", 404, "NOT_FOUND");
    level = 2;
  }
  return Category.create({ ...payload, slug, level });
}

export async function updateCategory(id, payload) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid category ID", 400, "VALIDATION_ERROR");
  }
  const updates = { ...payload };
  if (updates.slug) updates.slug = toSlug(updates.slug);

  if (updates.parentId) {
    if (String(updates.parentId) === String(id)) {
      throw new AppError("A category cannot be its own parent", 409, "CATEGORY_CYCLE");
    }
    const parent = await Category.findById(updates.parentId);
    if (!parent) throw new AppError("Parent category not found", 404, "NOT_FOUND");
    if (String(parent.parentId) === String(id)) {
      throw new AppError("Category parent creates a cycle", 409, "CATEGORY_CYCLE");
    }
    updates.level = 2;
  } else if (updates.parentId === null) {
    updates.level = 1;
  }

  const category = await Category.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
  if (!category) {
    throw new AppError("Category not found", 404, "NOT_FOUND");
  }
  return category;
}

export async function deleteCategory(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid category ID", 400, "VALIDATION_ERROR");
  }
  const category = await Category.findById(id);
  if (!category) {
    throw new AppError("Category not found", 404, "NOT_FOUND");
  }
  const activeCount = await Product.countDocuments({
    $or: [
      { category: category.slug },
      { categoryRef: category._id },
      { categoryIds: category._id },
    ],
    status: { $ne: "archived" },
    deletedAt: null,
  });
  if (activeCount > 0) {
    throw new AppError(
      `Category is used by ${activeCount} active product(s). Reassign or archive them first.`,
      409,
      "CATEGORY_IN_USE",
      { count: activeCount, link: `/admin?tab=products&category=${encodeURIComponent(category.slug)}` }
    );
  }
  category.isActive = false;
  category.deletedAt = new Date();
  await category.save();
  return category;
}
