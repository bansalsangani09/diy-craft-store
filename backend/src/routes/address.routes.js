import { Router } from "express";
import {
  createAddress,
  deleteAddress,
  listAddresses,
  updateAddress,
} from "../controllers/address.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { validateAddress, validateUpdateAddress } from "../validators/address.validator.js";

const router = Router();

router.use(authenticate);

router.get("/", listAddresses);
router.post("/", validateBody(validateAddress), createAddress);
router.put("/:id", validateBody(validateUpdateAddress), updateAddress);
router.delete("/:id", deleteAddress);

export default router;
