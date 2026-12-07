import { Router } from "express";
import {
  deleteReview,
  listProductReviews,
  upsertProductReview,
} from "../controllers/review.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { validateReview } from "../validators/review.validator.js";

const router = Router();

router.get("/product/:productId", listProductReviews);
router.post("/product/:productId", authenticate, validateBody(validateReview), upsertProductReview);
router.delete("/:id", authenticate, deleteReview);

export default router;
