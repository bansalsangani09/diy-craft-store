import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from "../controllers/product.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  validateCreateProduct,
  validateUpdateProduct,
} from "../validators/product.validator.js";

const router = Router();

router.get("/", listProducts);
router.get("/:slug", getProduct);

router.post(
  "/",
  authenticate,
  authorizeRoles("admin", "super_admin"),
  validateBody(validateCreateProduct),
  createProduct
);
router.put(
  "/:id",
  authenticate,
  authorizeRoles("admin", "super_admin"),
  validateBody(validateUpdateProduct),
  updateProduct
);
router.delete("/:id", authenticate, authorizeRoles("admin", "super_admin"), deleteProduct);

export default router;
