import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { ApiError } from "../utils/errors.js";
import { fail } from "../utils/response.js";

export function notFoundHandler(req: Request, res: Response): Response {
  return fail(res, 404, `Route not found: ${req.method} ${req.path}`);
}

function prismaErrorMessage(error: Prisma.PrismaClientKnownRequestError): {
  status: number;
  message: string;
} {
  switch (error.code) {
    case "P2002":
      return { status: 409, message: "A record with this value already exists" };
    case "P2003":
      return {
        status: 409,
        message: "This record is referenced by other data and cannot be changed",
      };
    case "P2025":
      return { status: 404, message: "Resource not found" };
    case "P2023":
      return { status: 400, message: "Invalid identifier supplied" };
    default:
      return { status: 400, message: "Database request could not be completed" };
  }
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): Response | void {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ApiError) {
    return fail(res, error.status, error.message);
  }

  if (error instanceof ZodError) {
    const message = error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join(" ");
    return fail(res, 400, message || "Validation failed");
  }

  if (error instanceof SyntaxError && "body" in error) {
    return fail(res, 400, "Malformed JSON body");
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const { status, message } = prismaErrorMessage(error);
    return fail(res, status, message);
  }

  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientValidationError
  ) {
    console.error("Database error:", error.message);
    return fail(
      res,
      error instanceof Prisma.PrismaClientInitializationError ? 503 : 400,
      error instanceof Prisma.PrismaClientInitializationError
        ? "Database is temporarily unavailable"
        : "Invalid database request",
    );
  }

  console.error("Unexpected error:", error);
  return fail(
    res,
    500,
    env.isProduction ? "Internal server error" : "Internal server error",
  );
}
