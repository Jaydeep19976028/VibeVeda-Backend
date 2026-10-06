import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/errors.js";
import type { CategoryDto } from "../types/dto.js";
import type {
  categoryCreateSchema,
  categoryListQuerySchema,
  categoryUpdateSchema,
} from "../validators/schemas.js";
import type { z } from "zod";

type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
type CategoryListInput = z.infer<typeof categoryListQuerySchema>;

type CategoryRow = Prisma.CategoryGetPayload<{
  include: { _count: { select: { products: true } } };
}>;

function serialize(category: CategoryRow): CategoryDto {
  return {
    id: category.id,
    name: category.name,
    description: category.description,
    color: category.color,
    status: category.status,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
    deletedAt: category.deletedAt,
    productCount: category._count.products,
  };
}

const activeProductCount = {
  products: { where: { deletedAt: null } },
};

async function assertNameAvailable(name: string, excludeId?: string): Promise<void> {
  const duplicate = await prisma.category.findFirst({
    where: {
      deletedAt: null,
      name: { equals: name, mode: "insensitive" },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
  });
  if (duplicate) {
    throw ApiError.conflict(`A category named "${name}" already exists`);
  }
}

export async function listCategories(params: CategoryListInput): Promise<{
  items: CategoryDto[];
  total: number;
}> {
  const where: Prisma.CategoryWhereInput = {
    deletedAt: params.includeDeleted ? undefined : null,
    ...(params.status !== "all" ? { status: params.status } : {}),
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: "insensitive" } },
            { description: { contains: params.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.category.findMany({
      where,
      include: { _count: { select: activeProductCount } },
      orderBy: { name: "asc" },
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    }),
    prisma.category.count({ where }),
  ]);

  return { items: rows.map(serialize), total };
}

export async function getCategoryById(
  id: string,
  includeDeleted = false,
): Promise<CategoryDto> {
  const category = await prisma.category.findFirst({
    where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
    include: { _count: { select: activeProductCount } },
  });
  if (!category) {
    throw ApiError.notFound("Category not found");
  }
  return serialize(category);
}

export async function createCategory(input: CategoryCreateInput): Promise<CategoryDto> {
  await assertNameAvailable(input.name);

  const category = await prisma.category.create({
    data: {
      id: randomUUID(),
      name: input.name,
      description: input.description ?? null,
      ...(input.color ? { color: input.color } : {}),
      status: input.status,
    },
    include: { _count: { select: activeProductCount } },
  });
  return serialize(category);
}

export async function updateCategory(
  id: string,
  input: CategoryUpdateInput,
): Promise<CategoryDto> {
  const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
  if (!existing) {
    throw ApiError.notFound("Category not found");
  }
  if (input.name) {
    await assertNameAvailable(input.name, id);
  }

  const category = await prisma.category.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      updatedAt: new Date(),
    },
    include: { _count: { select: activeProductCount } },
  });
  return serialize(category);
}

export async function softDeleteCategory(id: string): Promise<CategoryDto> {
  const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
  if (!existing) {
    throw ApiError.notFound("Category not found");
  }

  const activeProducts = await prisma.product.count({
    where: { categoryId: id, deletedAt: null },
  });
  if (activeProducts > 0) {
    throw ApiError.conflict(
      `Cannot delete "${existing.name}" — ${activeProducts} active product(s) still use it`,
    );
  }

  const category = await prisma.category.update({
    where: { id },
    data: { deletedAt: new Date(), updatedAt: new Date() },
    include: { _count: { select: activeProductCount } },
  });
  return serialize(category);
}

export async function restoreCategory(id: string): Promise<CategoryDto> {
  const existing = await prisma.category.findFirst({
    where: { id, deletedAt: { not: null } },
  });
  if (!existing) {
    throw ApiError.notFound("Deleted category not found");
  }
  await assertNameAvailable(existing.name, id);

  const category = await prisma.category.update({
    where: { id },
    data: { deletedAt: null, updatedAt: new Date() },
    include: { _count: { select: activeProductCount } },
  });
  return serialize(category);
}
