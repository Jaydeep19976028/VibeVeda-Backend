import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { created, ok, paginated } from "../utils/response.js";
import {
  contactEnquiryCreateSchema,
  contactEnquiryListQuerySchema,
  contactEnquiryUpdateSchema,
  idSchema,
} from "../validators/schemas.js";
import * as enquiriesService from "../services/contactEnquiries.service.js";

function paramId(req: Request): string {
  return idSchema.parse(req.params.id);
}

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = contactEnquiryCreateSchema.parse(req.body);
  const enquiry = await enquiriesService.createEnquiry(input);
  return created(res, enquiry);
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  const query = contactEnquiryListQuerySchema.parse(req.query);
  if (query.includeDeleted && !req.admin) {
    query.includeDeleted = false;
  }
  const { items, total } = await enquiriesService.listEnquiries(query);
  return paginated(res, items, {
    page: query.page,
    limit: query.limit,
    total,
  });
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const enquiry = await enquiriesService.getEnquiryById(paramId(req), Boolean(req.admin));
  return ok(res, enquiry);
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const input = contactEnquiryUpdateSchema.parse(req.body);
  const enquiry = await enquiriesService.updateEnquiry(paramId(req), input);
  return ok(res, enquiry);
});

export const softDelete = asyncHandler(async (req: Request, res: Response) => {
  const enquiry = await enquiriesService.softDeleteEnquiry(paramId(req));
  return ok(res, enquiry);
});

export const restore = asyncHandler(async (req: Request, res: Response) => {
  const enquiry = await enquiriesService.restoreEnquiry(paramId(req));
  return ok(res, enquiry);
});
