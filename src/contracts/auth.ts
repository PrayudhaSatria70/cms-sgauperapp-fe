import { z } from "zod";
import type { ServicesAccessMap } from "./common";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string; // e.g., "admin" | "user"
  banned: boolean;
  banReason?: string | null;
  banExpires?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AuthSession {
  id: string;
  token: string;
  expiresAt: string;
  userId: string;
  servicesAccess: ServicesAccessMap;
  rawServicesAccess?: string | null;
}

export interface SessionData {
  user: AuthUser;
  session: AuthSession;
}

export interface AuthPaginationInfo {
  totalUsers: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
}

export interface ServiceEntity {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ResourceEntity {
  id: string;
  serviceId: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt?: string;
  service?: { id: string; name: string };
}

export interface ActionEntity {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface RoleEntity {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface RolePermissionEntity {
  id: string;
  roleId: string;
  serviceId: string;
  resourceId: string;
  actionId: string;
  roleName?: string;
  serviceName?: string;
  resourceName?: string;
  actionName?: string;
  createdAt: string;
}

export interface UserRoleEntity {
  userId: string;
  roleId: string;
  userName?: string;
  userEmail?: string;
  roleName?: string;
  createdAt: string;
}

export const signInFormSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const createAccountSchema = z.object({
  name: z.string().min(1, "Nama lengkap wajib diisi"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  role: z.enum(["user", "admin"]).default("user"),
});

export const updateAccountSchema = z.object({
  name: z.string().min(1, "Nama lengkap wajib diisi"),
  email: z.string().email("Email tidak valid"),
  role: z.enum(["user", "admin"]).optional(),
});

export const banAccountSchema = z.object({
  banReason: z.string().min(1, "Alasan ban wajib diisi"),
  banExpiresIn: z.coerce.number().int().positive().optional(),
});

export const createRoleSchema = z.object({
  name: z.string().min(1, "Nama role wajib diisi"),
  description: z.string().optional(),
});

export const createServiceSchema = z.object({
  name: z.string().min(1, "Nama service wajib diisi"),
  description: z.string().optional(),
});

export const createResourceSchema = z.object({
  serviceId: z.string().min(1, "Service wajib dipilih"),
  name: z.string().min(1, "Nama resource wajib diisi"),
  description: z.string().optional(),
});

export const createActionSchema = z.object({
  name: z.string().min(1, "Nama action wajib diisi"),
  description: z.string().optional(),
});
