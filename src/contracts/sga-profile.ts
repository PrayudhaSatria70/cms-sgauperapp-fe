import { z } from "zod";
import { uuidV7Schema } from "./common";

/**
 * Kontrak SGA Profile (apps/sga-profile) menggunakan field `snake_case`.
 */

export const SGA_EVENT_STATUS = ["coming soon", "ongoing", "concluded"] as const;
export type SgaEventStatus = (typeof SGA_EVENT_STATUS)[number];

export interface SgaMission {
  id: string;
  title: string;
  description: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface SgaDivision {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface SgaRole {
  id: string;
  name: string;
  hierarchy_level: number;
  created_at: string;
  updated_at: string;
}

export interface SgaMember {
  id: string;
  fullname: string;
  division_id: string;
  role_id: string;
  linkedin_url: string | null;
  image_path: string | null;
  division?: { id: string; name: string };
  role?: { id: string; name: string; hierarchy_level: number };
  created_at: string;
  updated_at: string;
}

export interface SgaEvent {
  id: string;
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  location: string;
  status: SgaEventStatus;
  logo_path: string | null;
  registration_link: string | null;
  created_at: string;
  updated_at: string;
}

export const sgaMissionSchema = z.object({
  title: z.string().min(1, "Judul misi wajib diisi"),
  description: z.string().min(1, "Deskripsi misi wajib diisi"),
  display_order: z.coerce.number().int().min(1, "Urutan tampil minimal 1"),
});

export const sgaDivisionSchema = z.object({
  name: z.string().min(1, "Nama divisi wajib diisi"),
});

export const sgaRoleSchema = z.object({
  name: z.string().min(1, "Nama jabatan wajib diisi"),
  hierarchy_level: z.coerce.number().int().min(0, "Level hierarki minimal 0 (0 = tertinggi)"),
});

export const sgaMemberSchema = z.object({
  fullname: z.string().min(1, "Nama lengkap wajib diisi"),
  division_id: uuidV7Schema(),
  role_id: uuidV7Schema(),
  linkedin_url: z
    .string()
    .trim()
    .refine((v) => !v || /^https?:\/\/.+/.test(v), "URL LinkedIn harus diawali http:// atau https://")
    .optional(),
  image_path: z.string().optional(),
});

export const sgaEventSchema = z
  .object({
    name: z.string().min(1, "Nama event wajib diisi"),
    description: z.string().min(1, "Deskripsi wajib diisi"),
    start_date: z.string().min(1, "Tanggal mulai wajib diisi"),
    end_date: z.string().min(1, "Tanggal selesai wajib diisi"),
    location: z.string().min(1, "Lokasi wajib diisi"),
    status: z.enum(SGA_EVENT_STATUS),
    registration_link: z
      .string()
      .trim()
      .refine((v) => !v || /^https?:\/\/.+/.test(v), "Link registrasi harus URL valid")
      .optional(),
    logo_path: z.string().optional(),
  })
  .refine((data) => new Date(data.end_date).getTime() >= new Date(data.start_date).getTime(), {
    message: "Tanggal selesai harus setelah atau sama dengan tanggal mulai",
    path: ["end_date"],
  });
