import { Router } from "express";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from "../controllers/category.controller.js";
import { authenticate, optionalAuthenticate, requirePermission } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import {
  validateCreateCategory,
  validateUpdateCategory,
} from "../validators/category.validator.js";

const router = Router();

router.use((req,res,next)=>{
  if(req.method !== "GET" || req.query.includeInactive !== "true") return next();
  return optionalAuthenticate(req,res,()=>requirePermission("category:view")(req,res,next));
});

router.get("/", listCategories);
router.get("/:slug", getCategory);

router.post(
  "/",
  authenticate,
  requirePermission("category:create"),
  validateBody(validateCreateCategory),
  createCategory
);
router.put(
  "/:id",
  authenticate,
  requirePermission("category:update"),
  validateBody(validateUpdateCategory),
  updateCategory
);
router.delete("/:id", authenticate, requirePermission("category:delete"), deleteCategory);

export default router;
