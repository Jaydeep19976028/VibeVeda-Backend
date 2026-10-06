import { Router } from "express";
import * as categoriesController from "../controllers/categories.controller.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", optionalAuth, categoriesController.list);
router.get("/:id", optionalAuth, categoriesController.getById);
router.post("/", requireAuth, categoriesController.create);
router.put("/:id", requireAuth, categoriesController.update);
router.delete("/:id", requireAuth, categoriesController.softDelete);
router.patch("/:id/restore", requireAuth, categoriesController.restore);

export default router;
