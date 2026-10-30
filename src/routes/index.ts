import { Router } from "express";
import authRoutes from "./auth.routes.js";
import productsRoutes from "./products.routes.js";
import categoriesRoutes from "./categories.routes.js";
import contactEnquiriesRoutes from "./contactEnquiries.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import uploadsRoutes from "./uploads.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/products", productsRoutes);
router.use("/categories", categoriesRoutes);
router.use("/contact-enquiries", contactEnquiriesRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/uploads", uploadsRoutes);

export default router;
