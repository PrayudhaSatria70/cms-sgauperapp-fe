import { z } from "zod";
import { uuidV7Schema } from "./common";

/**
 * Kontrak Cakfest (apps/cakfest) menggunakan field `camelCase` + aturan bisnis head2head/judged.
 */

export const SCORING_TYPE = ["head2head", "judged"] as const;
export type ScoringType = (typeof SCORING_TYPE)[number];

export const MATCH_STATUS = ["scheduled", "ongoing", "finished", "cancelled"] as const;
export type MatchStatus = (typeof MATCH_STATUS)[number];

export const MATCH_RESULT = ["normal", "walkover"] as const;
export type MatchResult = (typeof MATCH_RESULT)[number];

export const TEAM_MEMBER_ROLE = ["leader", "core", "substitute"] as const;
export type TeamMemberRole = (typeof TEAM_MEMBER_ROLE)[number];

export const CONTESTANT_STATUS = ["active", "eliminated", "winner"] as const;
export type ContestantStatus = (typeof CONTESTANT_STATUS)[number];

export const CONTESTANT_EVENT_TYPE = ["plus", "minus"] as const;
export type ContestantEventType = (typeof CONTESTANT_EVENT_TYPE)[number];

export const MATCH_TEAM_CONTEXT = ["left", "right"] as const;
export type MatchTeamContext = (typeof MATCH_TEAM_CONTEXT)[number];

export interface CakfestCategory {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface CakfestCompetition {
  id: string;
  title: string;
  subtitle: string | null;
  description: string;
  totalPrize: number;
  registrationPrice: number;
  registrationUrl: string | null;
  guideUrl: string | null;
  coverUrl: string;
  categoryId: string;
  scoringType: ScoringType;
  maxQuota: number | null;
  currentQuota?: number;
  category?: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

export interface CakfestTimeline {
  id: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  location: string;
  createdAt: string;
  updatedAt: string;
}

export interface CakfestStage {
  id: string;
  competitionId: string;
  name: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CakfestTeam {
  id: string;
  competitionId: string;
  teamName: string;
  institutionName: string | null;
  leaderPhone: string;
  leaderEmail: string;
  logoUrl: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CakfestTeamMember {
  id: string;
  teamId: string;
  memberName: string;
  role: TeamMemberRole;
  studentIdNumber: string | null;
  idCardProofUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CakfestMatch {
  id: string;
  competitionId: string;
  stageId: string;
  leftTeamId: string;
  rightTeamId: string;
  winnerTeamId: string | null;
  startTime: string;
  endTime: string;
  location: string;
  status: MatchStatus;
  result: MatchResult | null;
  leftScore: number;
  rightScore: number;
  stage?: { id: string; name: string; order: number };
  leftTeam?: { id: string; teamName: string; logoUrl?: string | null };
  rightTeam?: { id: string; teamName: string; logoUrl?: string | null };
  winnerTeam?: { id: string; teamName: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CakfestMatchEvent {
  id: string;
  matchId: string;
  minute: number;
  teamContext: MatchTeamContext;
  detail: string | null;
  createdAt: string;
}

export interface CakfestContestant {
  id: string;
  competitionId: string;
  stageId: string;
  fullname: string;
  phone: string;
  email: string;
  studentIdNumber: string | null;
  idCardProofUrl: string | null;
  totalScore: number;
  finalRank: number | null;
  status: ContestantStatus;
  stage?: { id: string; name: string; order: number };
  createdAt: string;
  updatedAt: string;
}

export interface CakfestContestantEvent {
  id: string;
  contestantId: string;
  stageId: string;
  judgeUserId: string;
  value: number;
  type: ContestantEventType;
  detail: string | null;
  createdAt: string;
}

export interface CakfestSystemLog {
  id: string;
  eventDetail: string;
  actorUserId: string;
  createdAt: string;
}

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => !v || /^https?:\/\/.+/.test(v), "Harus berupa URL valid (http/https)")
  .optional();

export const cakfestCategorySchema = z.object({
  name: z.string().min(1, "Nama kategori wajib diisi"),
});

export const cakfestTimelineSchema = z
  .object({
    title: z.string().min(1, "Judul agenda wajib diisi"),
    description: z.string().min(1, "Deskripsi wajib diisi"),
    startDate: z.string().min(1, "Tanggal mulai wajib diisi"),
    endDate: z.string().min(1, "Tanggal selesai wajib diisi"),
    location: z.string().min(1, "Lokasi wajib diisi"),
  })
  .refine((data) => new Date(data.endDate).getTime() >= new Date(data.startDate).getTime(), {
    message: "Tanggal selesai harus >= tanggal mulai",
    path: ["endDate"],
  });

export const cakfestCompetitionSchema = z.object({
  title: z.string().min(1, "Judul lomba wajib diisi"),
  subtitle: z.string().optional(),
  description: z.string().min(1, "Deskripsi lomba wajib diisi"),
  totalPrize: z.coerce.number().nonnegative("Total hadiah tidak boleh negatif"),
  registrationPrice: z.coerce.number().nonnegative("Biaya registrasi tidak boleh negatif"),
  registrationUrl: optionalUrl,
  guideUrl: optionalUrl,
  coverUrl: z.string().min(1, "Cover lomba wajib diunggah"),
  categoryId: uuidV7Schema(),
  scoringType: z.enum(SCORING_TYPE),
  maxQuota: z
    .union([z.coerce.number().int().positive("Kuota harus > 0"), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
});

export const cakfestStageSchema = z.object({
  competitionId: uuidV7Schema(),
  name: z.string().min(1, "Nama babak wajib diisi"),
  order: z.coerce.number().int().positive("Urutan babak minimal 1"),
});

export const cakfestTeamSchema = z.object({
  competitionId: uuidV7Schema(),
  teamName: z.string().min(1, "Nama tim wajib diisi"),
  institutionName: z.string().optional(),
  leaderPhone: z.string().min(6, "Nomor HP leader wajib diisi"),
  leaderEmail: z.string().email("Email leader tidak valid"),
  logoUrl: z.string().optional(),
});

export const cakfestTeamMemberSchema = z.object({
  teamId: uuidV7Schema(),
  memberName: z.string().min(1, "Nama anggota wajib diisi"),
  role: z.enum(TEAM_MEMBER_ROLE),
  studentIdNumber: z.string().optional(),
});

export const cakfestMatchSchema = z
  .object({
    competitionId: uuidV7Schema(),
    stageId: uuidV7Schema(),
    leftTeamId: uuidV7Schema(),
    rightTeamId: uuidV7Schema(),
    startTime: z.string().min(1, "Waktu mulai wajib diisi"),
    endTime: z.string().min(1, "Waktu selesai wajib diisi"),
    location: z.string().min(1, "Lokasi pertandingan wajib diisi"),
    status: z.enum(MATCH_STATUS),
    result: z.enum(MATCH_RESULT).nullable().optional(),
    winnerTeamId: z.string().nullable().optional(),
    leftScore: z.coerce.number().int().nonnegative().default(0),
    rightScore: z.coerce.number().int().nonnegative().default(0),
  })
  .refine((d) => d.leftTeamId !== d.rightTeamId, {
    message: "Tim kiri dan tim kanan harus berbeda",
    path: ["rightTeamId"],
  })
  .refine((d) => new Date(d.endTime).getTime() >= new Date(d.startTime).getTime(), {
    message: "Waktu selesai harus >= waktu mulai",
    path: ["endTime"],
  })
  .refine(
    (d) => !d.winnerTeamId || d.winnerTeamId === d.leftTeamId || d.winnerTeamId === d.rightTeamId,
    {
      message: "Pemenang harus salah satu tim yang bertanding",
      path: ["winnerTeamId"],
    },
  );

export const cakfestMatchEventSchema = z.object({
  matchId: uuidV7Schema(),
  minute: z.coerce.number().int().nonnegative("Menit tidak boleh negatif"),
  teamContext: z.enum(MATCH_TEAM_CONTEXT),
  detail: z.string().optional(),
});

export const cakfestContestantSchema = z.object({
  competitionId: uuidV7Schema(),
  stageId: uuidV7Schema(),
  fullname: z.string().min(1, "Nama peserta wajib diisi"),
  phone: z.string().min(6, "Nomor telepon wajib diisi"),
  email: z.string().email("Format email tidak valid"),
  studentIdNumber: z.string().optional(),
  status: z.enum(CONTESTANT_STATUS).default("active"),
  finalRank: z
    .union([z.coerce.number().int().positive(), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
});

export const cakfestContestantEventSchema = z.object({
  contestantId: uuidV7Schema(),
  value: z.coerce.number().positive("Nilai skor harus lebih dari 0"),
  type: z.enum(CONTESTANT_EVENT_TYPE),
  detail: z.string().optional(),
});
