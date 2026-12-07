import { Router } from "express";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from "../controllers/category.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  validateCreateCategory,
  validateUpdateCategory,
} from "../validators/category.validator.js";

const router = Router();

router.get("/", listCategories);
router.get("/:slug", getCategory);

router.post(
  "/",
  authenticate,
  authorizeRoles("admin", "super_admin"),
  validateBody(validateCreateCategory),
  createCategory
);
router.put(
  "/:id",
  authenticate,
  authorizeRoles("admin", "super_admin"),
  validateBody(validateUpdateCategory),
  updateCategory
);
router.delete("/:id", authenticate, authorizeRoles("admin", "super_admin"), deleteCategory);

export default router;
