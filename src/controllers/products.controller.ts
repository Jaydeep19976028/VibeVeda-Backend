import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { created, ok, paginated } from "../utils/response.js";
import {
  idSchema,
  productCreateSchema,
  productListQuerySchema,
  productUpdateSchema,
} from "../validators/schemas.js";
import * as productsService from "../services/products.service.js";

function paramId(req: Request): string {
  return idSchema.parse(req.params.id);
}

export const list = asyncHandler(async (req: Request, res: Response) => {
  const query = productListQuerySchema.parse(req.query);
  if (query.includeDeleted && !req.admin) {
    query.includeDeleted = false;
  }
  const { items, total } = await productsService.listProducts(query);
  return paginated(res, items, {
    page: query.page,
    limit: query.limit,
    total,
  });
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const product = await productsService.getProductById(paramId(req), Boolean(req.admin));
  return ok(res, product);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = productCreateSchema.parse(req.body);
  const product = await productsService.createProduct(input);
  return created(res, product);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const id = paramId(req);
  const input = productUpdateSchema.parse(req.body);
  const product = await productsService.updateProduct(id, input);
  return ok(res, product);
});

export const softDelete = asyncHandler(async (req: Request, res: Response) => {
  const product = await productsService.softDeleteProduct(paramId(req));
  return ok(res, product);
});

export const restore = asyncHandler(async (req: Request, res: Response) => {
  const product = await productsService.restoreProduct(paramId(req));
  return ok(res, product);
});
