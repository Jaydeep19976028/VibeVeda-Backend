import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { AdminUser } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/errors.js";
import type { AdminDto, AuthResult } from "../types/dto.js";

const SALT_ROUNDS = 10;

/** Used to keep login timing consistent when an email does not exist. */
const DUMMY_HASH = bcrypt.hashSync("vibeveda-timing-equalizer", SALT_ROUNDS);

export function toAdminDto(admin: AdminUser): AdminDto {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: admin.role,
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

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  const token = jwt.sign(
    { email: admin.email, name: admin.name, role: admin.role },
    env.jwtSecret,
    { subject: admin.id, expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] },
  );

  return { token, admin: toAdminDto(admin) };
}

export async function getAdminById(id: string): Promise<AdminDto> {
  const admin = await prisma.adminUser.findFirst({ where: { id, deletedAt: null } });
  if (!admin) {
    throw ApiError.unauthorized("Session is no longer valid");
  }
  return toAdminDto(admin);
}
