import { resolveActiveUnitPrice } from "../services/pricing.service.js";
import * as productService from "../services/product.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export function storefrontProduct(product) {
  return { ...product.toJSON(), activePrice: resolveActiveUnitPrice(product).unitPrice };
}

export const listProducts = asyncHandler(async (req, res) => {
  const { products, pagination } = await productService.listProducts(req.query);
  res.json({ success: true, data: products.map(storefrontProduct), pagination, meta: pagination });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await productService.getProductBySlugOrId(req.params.slug);
  res.json({ success: true, data: storefrontProduct(product) });
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body);
  res.status(201).json({ success: true, data: product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body);
  res.json({ success: true, data: product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  await productService.deleteProduct(req.params.id);
  res.json({ success: true, message: "Product deleted" });
});
