import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ok } from "../utils/response.js";
import { getDashboardStats } from "../services/dashboard.service.js";

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await getDashboardStats();
  return ok(res, stats);
});
