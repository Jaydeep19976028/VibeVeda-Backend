export type AdminProfileDto = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  /** Maps to admin_users.bio */
  description: string | null;
  profileImage: string | null;
  jobTitle: string | null;
  department: string | null;
  location: string | null;
  role: string;
  lastLoginAt: Date | null;
  passwordChangedAt: Date | null;
  twoFactorEnabled: boolean;
  emailAlerts: boolean;
  weeklyDigest: boolean;
  lowStockAlerts: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type AuthResult = {
  token: string;
  admin: AdminProfileDto;
};

export type ChangePasswordResult = {
  message: string;
  passwordChangedAt: Date;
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
