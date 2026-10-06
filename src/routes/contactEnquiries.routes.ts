import { Router } from "express";
import * as enquiriesController from "../controllers/contactEnquiries.controller.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/", enquiriesController.create);
router.get("/", requireAuth, enquiriesController.list);
router.get("/:id", requireAuth, enquiriesController.getById);
router.put("/:id", requireAuth, enquiriesController.update);
router.delete("/:id", requireAuth, enquiriesController.softDelete);
router.patch("/:id/restore", requireAuth, enquiriesController.restore);

export default router;
