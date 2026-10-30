import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { created } from "../utils/response.js";
import { ApiError } from "../utils/errors.js";

export const upload = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    throw ApiError.badRequest("Choose an image to upload.");
  }
  const url = `${req.protocol}://${req.get("host")}/uploads/${file.filename}`;
  return created(res, { url });
});
