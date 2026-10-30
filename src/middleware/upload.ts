import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ApiError } from "../utils/errors.js";

const uploadsDir = path.join(process.cwd(), "uploads");

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    fs.mkdirSync(uploadsDir, { recursive: true });
    callback(null, uploadsDir);
  },
  filename: (_req, file, callback) => {
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}`;
    const extension = path.extname(file.originalname) || ".bin";
    callback(null, `${uniqueName}${extension}`);
  },
});

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  callback: multer.FileFilterCallback,
) => {
  if (file.mimetype.startsWith("image/")) {
    callback(null, true);
    return;
  }
  callback(ApiError.badRequest("Only image files are allowed."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
}).single("file");

export function uploadImage(req: Request, res: Response, next: NextFunction): void {
  upload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      next(
        ApiError.badRequest(
          error.code === "LIMIT_FILE_SIZE"
            ? "Image must be 5 MB or smaller."
            : "Could not process the uploaded image.",
        ),
      );
      return;
    }
    next(error);
  });
}
