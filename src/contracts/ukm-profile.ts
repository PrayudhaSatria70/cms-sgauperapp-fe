import { z } from "zod";
import { uuidV7Schema } from "./common";

/**
 * Kontrak UKM Profile (apps/ukm-profile) menggunakan field `camelCase`.
 */

export const UKM_PROGRAM_PERIOD = [
  "Daily",
  "Weekly",
  "Monthly",
  "Quarterly",
  "Semiannually",
  "Yearly",
] as const;
export type UkmProgramPeriod = (typeof UKM_PROGRAM_PERIOD)[number];

export interface UkmCategory {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface UkmProfile {
  id: string;
  name: string;
  description: string;
  vision: string;
  membersCount: number;
  coverImageUrl: string | null;
  logoUrl: string | null;
  instagramUrl: string | null;
  whatsappUrl: string | null;
  registrationLink: string | null;
  organizationCategoryId: string;
  organizationCategory?: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

export interface UkmMission {
  id: string;
  content: string;
  displayOrder: number;
  organizationProfileId: string;
  createdAt: string;
  updatedAt: string;
}

export interface UkmProgram {
  id: string;
  title: string;
  name: string;
  description: string;
  period: UkmProgramPeriod;
  note: string | null;
  organizationProfileId: string;
  createdAt: string;
  updatedAt: string;
}

export interface UkmManagement {
  id: string;
  name: string;
  division: string;
  position: string;
  organizationProfileId: string;
  createdAt: string;
  updatedAt: string;
}

export interface UkmActivity {
  id: string;
  title: string;
  description: string;
  activityDate: string;
  activityPhotoUrl: string;
  organizationProfileId: string;
  createdAt: string;
  updatedAt: string;
}

export const ukmCategorySchema = z.object({
  name: z.string().min(1, "Nama kategori wajib diisi"),
});

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => !v || /^https?:\/\/.+/.test(v), "Harus berupa URL valid (http/https)")
  .optional();

export const ukmProfileSchema = z.object({
  name: z.string().min(1, "Nama UKM wajib diisi"),
  description: z.string().min(1, "Deskripsi wajib diisi"),
  vision: z.string().min(1, "Visi organisasi wajib diisi"),
  membersCount: z.coerce.number().int().positive("Jumlah anggota harus lebih dari 0"),
  organizationCategoryId: uuidV7Schema(),
  coverImageUrl: z.string().optional(),
  logoUrl: z.string().optional(),
  instagramUrl: optionalUrl,
  whatsappUrl: optionalUrl,
  registrationLink: optionalUrl,
});

export const ukmMissionSchema = z.object({
  content: z.string().min(1, "Isi misi wajib diisi"),
  displayOrder: z.coerce.number().int().min(1, "Urutan minimal 1"),
  organizationProfileId: uuidV7Schema(),
});

export const ukmProgramSchema = z.object({
  title: z.string().min(1, "Judul program wajib diisi"),
  name: z.string().min(1, "Nama singkat program wajib diisi"),
  description: z.string().min(1, "Deskripsi program wajib diisi"),
  period: z.enum(UKM_PROGRAM_PERIOD),
  note: z.string().optional(),
  organizationProfileId: uuidV7Schema(),
});

export const ukmManagementSchema = z.object({
  name: z.string().min(1, "Nama pengurus wajib diisi"),
  division: z.string().min(1, "Divisi wajib diisi"),
  position: z.string().min(1, "Jabatan wajib diisi"),
  organizationProfileId: uuidV7Schema(),
});

export const ukmActivitySchema = z.object({
  title: z.string().min(1, "Judul aktivitas wajib diisi"),
  description: z.string().min(1, "Deskripsi aktivitas wajib diisi"),
  activityDate: z.string().min(1, "Tanggal aktivitas wajib diisi"),
  activityPhotoUrl: z.string().min(1, "Foto aktivitas wajib diunggah"),
  organizationProfileId: uuidV7Schema(),
});
