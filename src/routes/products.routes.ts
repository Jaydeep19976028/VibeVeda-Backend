import { Router } from "express";
import * as productsController from "../controllers/products.controller.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", optionalAuth, productsController.list);
router.get("/:id", optionalAuth, productsController.getById);
router.post("/", requireAuth, productsController.create);
router.put("/:id", requireAuth, productsController.update);
router.delete("/:id", requireAuth, productsController.softDelete);
router.patch("/:id/restore", requireAuth, productsController.restore);

export default router;
