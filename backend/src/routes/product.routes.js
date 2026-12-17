import {listProducts, getProduct, storefrontProduct} from "../controllers/product.controller.js";
import { Router } from "express";
import * as productService from "../services/product.service.js";
import * as reviewService from "../services/review.service.js";
import { authenticate, optionalAuthenticate, requirePermission } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  validateCreateProduct,
  validateUpdateProduct,
} from "../validators/product.validator.js";

const router = Router();

router.use((req,res,next)=>{
  if(req.method !== "GET" || req.query.includeInactive !== "true") return next();
  return optionalAuthenticate(req,res,()=>requirePermission("product:view")(req,res,next));
});

router.get("/", listProducts);

router.get(
  "/:slug/related",
  asyncHandler(async (req, res) => {
    const data = await productService.getRelatedProducts(req.params.slug);
    res.json({ success: true, data: data.map(storefrontProduct) });
  })
);

router.get(
  "/:slug/reviews",
  asyncHandler(async (req, res) => {
    const result = await reviewService.listProductReviews(req.params.slug, req.query);
    res.json({ success: true, data: result.reviews, pagination: result.pagination });
  })
);

router.post(
  "/:productId/reviews",
  authenticate,
  asyncHandler(async (req, res) => {
    const data = await reviewService.createOrUpdateReview(req.params.productId, req.user, req.body);
    res.status(201).json({ success: true, data });
  })
);

router.get("/:slug", getProduct);

router.post(
  "/",
  authenticate,
  requirePermission("product:create"),
  validateBody(validateCreateProduct),
  asyncHandler(async (req, res) => {
    const product = await productService.createProduct(req.body);
    res.status(201).json({ success: true, data: product });
  })
);

router.put(
  "/:id",
  authenticate,
  requirePermission("product:update"),
  validateBody(validateUpdateProduct),
  asyncHandler(async (req, res) => {
    const product = await productService.updateProduct(req.params.id, req.body);
    res.json({ success: true, data: product });
  })
);

router.delete(
  "/:id",
  authenticate,
  requirePermission("product:delete"),
  asyncHandler(async (req, res) => {
    await productService.deleteProduct(req.params.id);
    res.json({ success: true, message: "Product archived" });
  })
);

export default router;
