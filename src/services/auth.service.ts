import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { AdminUser } from "@prisma/client";
import type { z } from "zod";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/errors.js";
import type {
  AdminProfileDto,
  AuthResult,
  ChangePasswordResult,
} from "../types/dto.js";
import type { profileUpdateSchema } from "../validators/schemas.js";

type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

const SALT_ROUNDS = 10;

/** Used to keep login timing consistent when an email does not exist. */
const DUMMY_HASH = bcrypt.hashSync("vibeveda-timing-equalizer", SALT_ROUNDS);

export function toAdminProfileDto(admin: AdminUser): AdminProfileDto {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    phone: admin.phone,
    description: admin.bio,
    profileImage: admin.profileImage,
    jobTitle: admin.jobTitle,
    department: admin.department,
    location: admin.location,
    role: admin.role,
    lastLoginAt: admin.lastLoginAt,
    passwordChangedAt: admin.passwordChangedAt,
    twoFactorEnabled: admin.twoFactorEnabled,
    emailAlerts: admin.emailAlerts,
    weeklyDigest: admin.weeklyDigest,
    lowStockAlerts: admin.lowStockAlerts,
    createdAt: admin.createdAt,
    updatedAt: admin.updatedAt,
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const admin = await prisma.adminUser.findFirst({
    where: { email: { equals: normalizedEmail, mode: "insensitive" }, deletedAt: null },
  });

  const valid = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !valid) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  const lastLoginAt = new Date();
  const updated = await prisma.adminUser.update({
    where: { id: admin.id },
    data: { lastLoginAt },
  });

  const token = jwt.sign(
    { email: admin.email, name: admin.name, role: admin.role },
    env.jwtSecret,
    { subject: admin.id, expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] },
  );

  return { token, admin: toAdminProfileDto({ ...updated }) };
}

export async function getAdminById(id: string): Promise<AdminProfileDto> {
  const admin = await prisma.adminUser.findFirst({ where: { id, deletedAt: null } });
  if (!admin) {
    throw ApiError.unauthorized("Session is no longer valid");
  }
  return toAdminProfileDto(admin);
}

export async function updateProfile(
  id: string,
  input: ProfileUpdateInput,
): Promise<AdminProfileDto> {
  const existing = await prisma.adminUser.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    throw ApiError.unauthorized("Session is no longer valid");
  }

  const updated = await prisma.adminUser.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.description !== undefined ? { bio: input.description } : {}),
      ...(input.profileImage !== undefined ? { profileImage: input.profileImage } : {}),
      ...(input.jobTitle !== undefined ? { jobTitle: input.jobTitle } : {}),
      ...(input.department !== undefined ? { department: input.department } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      updatedAt: new Date(),
    },
  });

  return toAdminProfileDto(updated);
}

export async function changePassword(
  id: string,
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  const admin = await prisma.adminUser.findFirst({
    where: { id, deletedAt: null },
  });
  if (!admin) {
    throw ApiError.unauthorized("Session is no longer valid");
  }

  const valid = await bcrypt.compare(
    currentPassword,
    admin.passwordHash ?? DUMMY_HASH,
  );
  if (!valid) {
    throw ApiError.badRequest("Current password is incorrect");
  }

  const passwordChangedAt = new Date();
  await prisma.adminUser.update({
    where: { id },
    data: {
      passwordHash: await hashPassword(newPassword),
      passwordChangedAt,
      updatedAt: passwordChangedAt,
    },
  });

  return { message: "Password changed successfully", passwordChangedAt };
}
