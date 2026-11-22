import { randomUUID } from "node:crypto";
import type { Prisma, Product } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/errors.js";
import type {
  CategorySummaryDto,
  ProductDto,
  ProductImageDto,
} from "../types/dto.js";
import type {
  productCreateSchema,
  productListQuerySchema,
  productUpdateSchema,
} from "../validators/schemas.js";
import type { z } from "zod";

type ProductCreateInput = z.infer<typeof productCreateSchema>;
type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
type ProductListInput = z.infer<typeof productListQuerySchema>;

type ProductWithRelations = Product & {
  category: CategorySummaryDto | null;
  images: ProductImageDto[];
};

const baseInclude = {
  category: {
    select: { id: true, name: true, color: true, status: true },
  },
  images: {
    where: { deletedAt: null },
    orderBy: { position: "asc" as const },
    select: {
      id: true,
      url: true,
      position: true,
      isPrimary: true,
      altText: true,
    },
  },
};

function serialize(product: ProductWithRelations): ProductDto {
  return {
    id: product.id,
    categoryId: product.categoryId,
    name: product.name,
    description: product.description,
    price: Number(product.price),
    stock: product.stock,
    sold: product.sold,
    status: product.status,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    deletedAt: product.deletedAt,
    category: product.category,
    images: product.images,
  };
}

type ImageRow = {
  id: string;
  url: string;
  position: number;
  isPrimary: boolean;
  altText: string | null;
};

function buildImageRows(
  images: ProductCreateInput["images"],
): ImageRow[] {
  const rows: ImageRow[] = (images ?? []).map((image, index) => ({
    id: randomUUID(),
    url: image.url,
    position: image.position ?? index + 1,
    isPrimary: image.isPrimary ?? false,
    altText: image.altText ?? null,
  }));

  if (rows.length > 0 && !rows.some((row) => row.isPrimary)) {
    rows[0].isPrimary = true;
  }
  return rows;
}

export async function listProducts(params: ProductListInput): Promise<{
  items: ProductDto[];
  total: number;
}> {
  const where: Prisma.ProductWhereInput = {
    deletedAt: params.includeDeleted ? undefined : null,
    ...(params.status !== "all" ? { status: params.status } : {}),
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: "insensitive" } },
            { category: { name: { contains: params.search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: baseInclude,
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    }),
    prisma.product.count({ where }),
  ]);

  return { items: rows.map(serialize), total };
}

export async function getProductById(
  id: string,
  includeDeleted = false,
): Promise<ProductDto> {
  const product = await prisma.product.findFirst({
    where: { id, ...(includeDeleted ? {} : { deletedAt: null }) },
    include: baseInclude,
  });
  if (!product) {
    throw ApiError.notFound("Product not found");
  }
  return serialize(product);
}

export async function createProduct(input: ProductCreateInput): Promise<ProductDto> {
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, deletedAt: null },
  });
  if (!category) {
    throw ApiError.badRequest("Selected category does not exist");
  }

  const id = randomUUID();
  const product = await prisma.product.create({
    data: {
      id,
      categoryId: input.categoryId,
      name: input.name,
      description: input.description ?? null,
      price: input.price,
      stock: input.stock,
      sold: input.sold,
      status: input.status,
      images: { create: buildImageRows(input.images) },
    },
    include: baseInclude,
  });
  return serialize(product);
}

export async function updateProduct(
  id: string,
  input: ProductUpdateInput,
): Promise<ProductDto> {
  const existing = await prisma.product.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    throw ApiError.notFound("Product not found");
  }

  if (input.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: input.categoryId, deletedAt: null },
    });
    if (!category) {
      throw ApiError.badRequest("Selected category does not exist");
    }
  }

  const { images, ...scalar } = input;

  const product = await prisma.$transaction(async (tx) => {
    if (images !== undefined) {
      await tx.productImage.updateMany({
        where: { productId: id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      const rows = buildImageRows(images);
      if (rows.length > 0) {
        await tx.productImage.createMany({
          data: rows.map((row) => ({ ...row, productId: id })),
        });
      }
    }

    return tx.product.update({
      where: { id },
      data: {
        ...(scalar.name !== undefined ? { name: scalar.name } : {}),
        ...(scalar.description !== undefined ? { description: scalar.description } : {}),
        ...(scalar.price !== undefined ? { price: scalar.price } : {}),
        ...(scalar.stock !== undefined ? { stock: scalar.stock } : {}),
        ...(scalar.sold !== undefined ? { sold: scalar.sold } : {}),
        ...(scalar.status !== undefined ? { status: scalar.status } : {}),
        ...(scalar.categoryId !== undefined ? { categoryId: scalar.categoryId } : {}),
        updatedAt: new Date(),
      },
      include: baseInclude,
    });
  });

  return serialize(product);
}

export async function softDeleteProduct(id: string): Promise<ProductDto> {
  const existing = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!existing) {
    throw ApiError.notFound("Product not found");
  }
  const product = await prisma.product.update({
    where: { id },
    data: { deletedAt: new Date(), updatedAt: new Date() },
    include: baseInclude,
  });
  return serialize(product);
}

export async function restoreProduct(id: string): Promise<ProductDto> {
  const existing = await prisma.product.findFirst({
    where: { id, deletedAt: { not: null } },
  });
  if (!existing) {
    throw ApiError.notFound("Deleted product not found");
  }
  const product = await prisma.product.update({
    where: { id },
    data: { deletedAt: null, updatedAt: new Date() },
    include: baseInclude,
  });
  return serialize(product);
}
