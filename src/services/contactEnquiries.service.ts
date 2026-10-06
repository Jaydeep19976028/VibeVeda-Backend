import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/errors.js";
import type { ContactEnquiryDto } from "../types/dto.js";
import type {
  contactEnquiryCreateSchema,
  contactEnquiryListQuerySchema,
  contactEnquiryUpdateSchema,
} from "../validators/schemas.js";
import type { z } from "zod";

type EnquiryCreateInput = z.infer<typeof contactEnquiryCreateSchema>;
type EnquiryUpdateInput = z.infer<typeof contactEnquiryUpdateSchema>;
type EnquiryListInput = z.infer<typeof contactEnquiryListQuerySchema>;

function serialize(enquiry: {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}): ContactEnquiryDto {
  return {
    id: enquiry.id,
    name: enquiry.name,
    email: enquiry.email,
    phone: enquiry.phone,
    message: enquiry.message,
    status: enquiry.status,
    createdAt: enquiry.createdAt,
    updatedAt: enquiry.updatedAt,
    deletedAt: enquiry.deletedAt,
  };
}

export async function createEnquiry(input: EnquiryCreateInput): Promise<ContactEnquiryDto> {
  const enquiry = await prisma.contactEnquiry.create({
    data: {
      id: randomUUID(),
      name: input.name,
      email: input.email.trim().toLowerCase(),
      phone: input.phone ?? null,
      message: input.message,
      status: "pending",
    },
  });
  return serialize(enquiry);
}

export async function listEnquiries(params: EnquiryListInput): Promise<{
  items: ContactEnquiryDto[];
  total: number;
}> {
  const where: Prisma.ContactEnquiryWhereInput = {
    deletedAt: params.includeDeleted ? undefined : null,
    ...(params.status !== "all" ? { status: params.status } : {}),
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: "insensitive" } },
            { email: { contains: params.search, mode: "insensitive" } },
            { phone: { contains: params.search, mode: "insensitive" } },
            { message: { contains: params.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.contactEnquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    }),
    prisma.contactEnquiry.count({ where }),
  ]);

  return { items: rows.map(serialize), total };
}

export async function getEnquiryById(
  id: string,
  includeDeleted = false,
): Promise<ContactEnquiryDto> {
  const enquiry = await prisma.contactEnquiry.findFirst({
    where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
  });
  if (!enquiry) {
    throw ApiError.notFound("Contact enquiry not found");
  }
  return serialize(enquiry);
}

export async function updateEnquiry(
  id: string,
  input: EnquiryUpdateInput,
): Promise<ContactEnquiryDto> {
  const existing = await prisma.contactEnquiry.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    throw ApiError.notFound("Contact enquiry not found");
  }

  const enquiry = await prisma.contactEnquiry.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.email !== undefined ? { email: input.email.trim().toLowerCase() } : {}),
      ...(input.phone !== undefined ? { phone: input.phone || null } : {}),
      ...(input.message !== undefined ? { message: input.message } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      updatedAt: new Date(),
    },
  });
  return serialize(enquiry);
}

export async function softDeleteEnquiry(id: string): Promise<ContactEnquiryDto> {
  const existing = await prisma.contactEnquiry.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    throw ApiError.notFound("Contact enquiry not found");
  }
  const enquiry = await prisma.contactEnquiry.update({
    where: { id },
    data: { deletedAt: new Date(), updatedAt: new Date() },
  });
  return serialize(enquiry);
}

export async function restoreEnquiry(id: string): Promise<ContactEnquiryDto> {
  const existing = await prisma.contactEnquiry.findFirst({
    where: { id, deletedAt: { not: null } },
  });
  if (!existing) {
    throw ApiError.notFound("Deleted contact enquiry not found");
  }
  const enquiry = await prisma.contactEnquiry.update({
    where: { id },
    data: { deletedAt: null, updatedAt: new Date() },
  });
  return serialize(enquiry);
}
