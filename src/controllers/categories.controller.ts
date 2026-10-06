import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { created, ok, paginated } from "../utils/response.js";
import {
  categoryCreateSchema,
  categoryListQuerySchema,
  categoryUpdateSchema,
  idSchema,
} from "../validators/schemas.js";
import * as categoriesService from "../services/categories.service.js";

function paramId(req: Request): string {
  return idSchema.parse(req.params.id);
}

export const list = asyncHandler(async (req: Request, res: Response) => {
  const query = categoryListQuerySchema.parse(req.query);
  if (query.includeDeleted && !req.admin) {
    query.includeDeleted = false;
  }
  const { items, total } = await categoriesService.listCategories(query);
  return paginated(res, items, {
    page: query.page,
    limit: query.limit,
    total,
  });
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoriesService.getCategoryById(
    paramId(req),
    Boolean(req.admin),
  );
  return ok(res, category);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = categoryCreateSchema.parse(req.body);
  const category = await categoriesService.createCategory(input);
  return created(res, category);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const input = categoryUpdateSchema.parse(req.body);
  const category = await categoriesService.updateCategory(paramId(req), input);
  return ok(res, category);
});

export const softDelete = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoriesService.softDeleteCategory(paramId(req));
  return ok(res, category);
});

export const restore = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoriesService.restoreCategory(paramId(req));
  return ok(res, category);
});
