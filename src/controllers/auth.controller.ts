import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ok } from "../utils/response.js";
import { loginSchema } from "../validators/schemas.js";
import * as authService from "../services/auth.service.js";

export const login = asyncHandler(async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);
  const result = await authService.login(input.email, input.password);
  return ok(res, result);
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  return ok(res, { message: "Signed out" });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const admin = await authService.getAdminById(req.admin!.id);
  return ok(res, admin);
});
