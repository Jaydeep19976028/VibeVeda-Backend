import { Router } from "express";
import * as uploadsController from "../controllers/uploads.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";

const router = Router();

router.post("/", requireAuth, uploadImage, uploadsController.upload);

export default router;
