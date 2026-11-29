import { z } from "zod";

export const idSchema = z
  .string()
  .trim()
  .min(1, "Identifier is required")
  .max(64, "Identifier is too long")
  .regex(/^[A-Za-z0-9_-]+$/, "Identifier contains invalid characters");

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(255, "Email must be 255 characters or fewer")
  .email("Enter a valid email address");

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().max(160).optional(),
  includeDeleted: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .transform((value) => value === true || value === "true"),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(200),
});

const profilePhoneSchema = z
  .string()
  .trim()
  .max(30, "Phone number must be 30 characters or fewer")
  .regex(/^[+0-9()\-\s.]*$/, "Phone number contains invalid characters")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Full name is required").max(120).optional(),
    phone: profilePhoneSchema,
    description: z.string().trim().max(2000).nullable().optional(),
    profileImage: z
      .string()
      .trim()
      .max(500, "Profile image URL must be 500 characters or fewer")
      .nullable()
      .optional()
      .or(z.literal("").transform(() => null)),
    jobTitle: z.string().trim().max(80).nullable().optional(),
    department: z.string().trim().max(80).nullable().optional(),
    location: z.string().trim().max(120).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required").max(200),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(200),
    confirmPassword: z.string().min(1, "Confirm password is required").max(200),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "New password and confirm password do not match",
    path: ["confirmPassword"],
  });

export const productStatusSchema = z.enum(["active", "inactive"]);
export const categoryStatusSchema = z.enum(["active", "inactive"]);
export const enquiryStatusSchema = z.enum(["pending", "in_progress", "resolved"]);

const imageSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Image URL is required")
    .max(500, "Image URL must be 500 characters or fewer"),
  position: z.coerce.number().int().min(1).max(999).optional(),
  isPrimary: z.boolean().optional(),
  altText: z.string().trim().max(160).optional().nullable(),
});

const productBody = {
  name: z.string().trim().min(1, "Product name is required").max(160),
  description: z.string().trim().max(5000).optional().nullable(),
  price: z.coerce
    .number({ message: "Price must be a number" })
    .positive("Price must be greater than zero")
    .max(99999999.99, "Price is too large"),
  stock: z.coerce
    .number({ message: "Stock must be a number" })
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative")
    .default(0),
  sold: z.coerce
    .number({ message: "Units sold must be a number" })
    .int("Units sold must be a whole number")
    .min(0, "Units sold cannot be negative")
    .default(0),
  categoryId: idSchema,
  status: productStatusSchema.default("active"),
  images: z.array(imageSchema).max(12, "A product can have at most 12 images").optional(),
};

export const productCreateSchema = z.object(productBody);

export const productUpdateSchema = z
  .object({ ...productBody, sold: productBody.sold.optional(), stock: productBody.stock.optional(), status: productBody.status.optional() })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update",
  });

export const productListQuerySchema = paginationSchema.extend({
  categoryId: idSchema.optional(),
  status: z.enum(["active", "inactive", "all"]).default("all"),
});

const categoryBody = {
  name: z.string().trim().min(1, "Category name is required").max(120),
  description: z.string().trim().max(2000).optional().nullable(),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value such as #14341f")
    .optional(),
  status: categoryStatusSchema.default("active"),
};

export const categoryCreateSchema = z.object(categoryBody);
export const categoryUpdateSchema = z
  .object(categoryBody)
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update",
  });

export const categoryListQuerySchema = paginationSchema.extend({
  status: z.enum(["active", "inactive", "all"]).default("all"),
});

export const contactEnquiryCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .max(30, "Phone number must be 30 characters or fewer")
    .regex(/^[+0-9()\-\s.]*$/, "Phone number contains invalid characters")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .max(5000, "Message must be 5000 characters or fewer"),
});

export const contactEnquiryUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    email: emailSchema.optional(),
    phone: z
      .string()
      .trim()
      .max(30)
      .regex(/^[+0-9()\-\s.]*$/, "Phone number contains invalid characters")
      .optional()
      .or(z.literal("").transform(() => undefined)),
    message: z.string().trim().min(1).max(5000).optional(),
    status: enquiryStatusSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update",
  });

export const contactEnquiryListQuerySchema = paginationSchema.extend({
  status: z.enum(["pending", "in_progress", "resolved", "all"]).default("all"),
});
