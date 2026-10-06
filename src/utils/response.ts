import type { Response } from "express";

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export function ok<T>(res: Response, data: T, status = 200): Response {
  return res.status(status).json({ success: true, data });
}

export function created<T>(res: Response, data: T): Response {
  return ok(res, data, 201);
}

export function fail(res: Response, status: number, message: string): Response {
  return res.status(status).json({ success: false, message });
}

export function paginated<T>(
  res: Response,
  data: T[],
  meta: Omit<Pagination, "totalPages">,
): Response {
  return res.status(200).json({
    success: true,
    data,
    pagination: {
      ...meta,
      totalPages: Math.max(1, Math.ceil(meta.total / meta.limit)),
    },
  });
}
