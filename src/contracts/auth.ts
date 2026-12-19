import { z } from "zod";
import type { ServicesAccessMap } from "./common";

export const SYSTEM_ROLES = ["admin", "user", "service account"] as const;
export type SystemRole = (typeof SYSTEM_ROLES)[number];

export const SGA_ACCOUNT_DIVISIONS = [
  "Executive Board",
  "Media And Information",
  "Research And Technology",
  "Public And Community Relations",
  "UKM Development",
  "Business And Partnership",
  "Intellectual And Career Development",
  "Student Advocacy And Welfare",
] as const;
export type SgaAccountDivision = (typeof SGA_ACCOUNT_DIVISIONS)[number];

export const ACCESS_STATUS = ["approved", "pending", "rejected", "revoked"] as const;
export type AccessStatus = (typeof ACCESS_STATUS)[number];

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: SystemRole; // Disamakan: admin | user | service account
  division: SgaAccountDivision;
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
  systemRole: SystemRole;
  description: string | null;
  status: AccessStatus;
  createdAt: string;
  assignedAccounts?: Array<{ id: string; name: string; email: string }>;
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

/**
 * Access Binding (Role <-> Service lifecycle status)
 * Kontrol status: approved | pending | rejected | revoked
 */
export interface AccessBindingEntity {
  id: string;
  roleId: string;
  serviceId: string;
  status: AccessStatus;
  note: string | null;
  updatedBy: string | null;
  updatedAt: string;
  roleName?: string;
  serviceName?: string;
}

/**
 * Active User Session (selaras dengan tabel `session` di apps/auth Better Auth)
 */
export interface ActiveSessionEntity {
  id: string;
  token: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userRole?: SystemRole;
  ipAddress: string | null;
  userAgent: string | null;
  city: string | null;
  country: string | null;
  timezone: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent?: boolean;
}

export const signInFormSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const createAccountSchema = z.object({
  name: z.string().min(1, "Nama lengkap wajib diisi"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  role: z.enum(SYSTEM_ROLES).default("user"),
  division: z.enum(SGA_ACCOUNT_DIVISIONS),
});

export const updateAccountSchema = z.object({
  name: z.string().min(1, "Nama lengkap wajib diisi"),
  email: z.string().email("Email tidak valid"),
  role: z.enum(SYSTEM_ROLES),
  division: z.enum(SGA_ACCOUNT_DIVISIONS),
});

export const banAccountSchema = z.object({
  banReason: z.string().min(1, "Alasan ban wajib diisi"),
  banExpiresIn: z.coerce.number().int().positive().optional(),
});

export const createRoleSchema = z.object({
  name: z.string().min(1, "Nama role wajib diisi"),
  systemRole: z.enum(SYSTEM_ROLES).default("user"),
  description: z.string().optional(),
  status: z.enum(ACCESS_STATUS).default("approved"),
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
