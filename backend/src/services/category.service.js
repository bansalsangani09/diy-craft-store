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
  const filter = query.includeInactive === "true" ? {} : { isActive: true };
  const [categories, counts] = await Promise.all([
    Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true } },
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
  const category = await Category.findOne({ slug: String(slug).toLowerCase(), isActive: true }).lean();
  if (!category) {
    throw new AppError("Category not found", 404);
  }
  return { ...category, id: category.slug };
}

export async function createCategory(payload) {
  const slug = payload.slug ? toSlug(payload.slug) : toSlug(payload.shortName || payload.name);
  return Category.create({ ...payload, slug });
}

export async function updateCategory(id, payload) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid category ID", 400);
  }
  const updates = { ...payload };
  if (updates.slug) updates.slug = toSlug(updates.slug);

  const category = await Category.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });
  if (!category) {
    throw new AppError("Category not found", 404);
  }
  return category;
}

export async function deleteCategory(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("Invalid category ID", 400);
  }
  const category = await Category.findByIdAndDelete(id);
  if (!category) {
    throw new AppError("Category not found", 404);
  }
  return category;
}
