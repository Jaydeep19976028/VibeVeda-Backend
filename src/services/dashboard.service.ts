import { prisma } from "../config/prisma.js";
import type { CategorySummaryDto, DashboardStats, RecentProductDto } from "../types/dto.js";

const DEFAULT_LOW_STOCK_THRESHOLD = 10;

type ProductRow = {
  id: string;
  name: string;
  price: unknown;
  stock: number;
  sold: number;
  status: string;
  createdAt: Date;
  deletedAt: Date | null;
  category: { id: string; name: string; color: string; status: string } | null;
  images: { url: string; position: number; isPrimary: boolean }[];
};

function serializeRecentProduct(row: ProductRow): RecentProductDto {
  const sorted = [...row.images].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.position - b.position;
  });
  return {
    id: row.id,
    name: row.name,
    price: Number(row.price),
    stock: row.stock,
    sold: row.sold,
    status: row.status,
    createdAt: row.createdAt,
    deletedAt: row.deletedAt,
    category: row.category as CategorySummaryDto | null,
    image: sorted[0]?.url ?? null,
  };
}

const productInclude = {
  category: { select: { id: true, name: true, color: true, status: true } },
  images: {
    where: { deletedAt: null },
    orderBy: { position: "asc" as const },
    select: { url: true, position: true, isPrimary: true },
  },
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const setting = await prisma.setting.findFirst({ where: { deletedAt: null } });
  const lowStockThreshold = setting?.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;

  const [
    totalProducts,
    activeProducts,
    lowStockProducts,
    totalCategories,
    activeCategories,
    totalCustomers,
    totalEnquiries,
    pendingEnquiries,
    resolvedEnquiries,
    recentProducts,
    recentEnquiries,
    topProducts,
  ] = await Promise.all([
    prisma.product.count({ where: { deletedAt: null } }),
    prisma.product.count({ where: { deletedAt: null, status: "active" } }),
    prisma.product.count({
      where: { deletedAt: null, stock: { lte: lowStockThreshold }, status: "active" },
    }),
    prisma.category.count({ where: { deletedAt: null } }),
    prisma.category.count({ where: { deletedAt: null, status: "active" } }),
    prisma.customer.count({ where: { deletedAt: null } }),
    prisma.contactEnquiry.count({ where: { deletedAt: null } }),
    prisma.contactEnquiry.count({ where: { deletedAt: null, status: "pending" } }),
    prisma.contactEnquiry.count({ where: { deletedAt: null, status: "resolved" } }),
    prisma.product.findMany({
      where: { deletedAt: null },
      include: productInclude,
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.contactEnquiry.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.product.findMany({
      where: { deletedAt: null },
      include: productInclude,
      orderBy: [{ sold: "desc" }, { createdAt: "desc" }],
      take: 5,
    }),
  ]);

  return {
    totalProducts,
    activeProducts,
    lowStockProducts,
    totalCategories,
    activeCategories,
    totalCustomers,
    totalEnquiries,
    pendingEnquiries,
    resolvedEnquiries,
    recentProducts: recentProducts.map(serializeRecentProduct),
    recentEnquiries,
    topProducts: topProducts.map(serializeRecentProduct),
  };
}
