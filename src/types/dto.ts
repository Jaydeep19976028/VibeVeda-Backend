export type AdminDto = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type AuthResult = {
  token: string;
  admin: AdminDto;
};

export type CategorySummaryDto = {
  id: string;
  name: string;
  color: string;
  status: string;
};

export type ProductImageDto = {
  id: string;
  url: string;
  position: number;
  isPrimary: boolean;
  altText: string | null;
};

export type ProductDto = {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  sold: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  category: CategorySummaryDto | null;
  images: ProductImageDto[];
};

export type CategoryDto = {
  id: string;
  name: string;
  description: string | null;
  color: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  productCount: number;
};

export type ContactEnquiryDto = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
};

export type RecentProductDto = {
  id: string;
  name: string;
  price: number;
  stock: number;
  sold: number;
  status: string;
  createdAt: Date;
  deletedAt: Date | null;
  category: CategorySummaryDto | null;
  image: string | null;
};

export type DashboardStats = {
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  totalCategories: number;
  activeCategories: number;
  totalCustomers: number;
  totalEnquiries: number;
  pendingEnquiries: number;
  resolvedEnquiries: number;
  recentProducts: RecentProductDto[];
  recentEnquiries: ContactEnquiryDto[];
  topProducts: RecentProductDto[];
};
