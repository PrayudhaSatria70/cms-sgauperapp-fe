import {
  ShieldCheck,
  Building2,
  GraduationCap,
  Trophy,
  LayoutGrid,
  Users,
  KeyRound,
  Lock,
  Layers,
  Target,
  Briefcase,
  UserCheck,
  CalendarDays,
  FolderKanban,
  Clock,
  Swords,
  ScrollText,
  type LucideIcon,
} from "lucide-react";

export type ServiceId = "superapp-auth" | "sga-profile" | "ukm-profile" | "cakfest";

export interface ServiceNavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  resource?: string;
  action?: string;
  adminOnly?: boolean;
}

export interface ServiceDefinition {
  id: ServiceId;
  name: string;
  shortName: string;
  description: string;
  abacKey: string | null; // null berarti hanya cek role === "admin" (apps/auth)
  basePath: string;
  homePath: string;
  accentColor: string;
  icon: LucideIcon;
  menus: ServiceNavItem[];
}

export const SERVICE_DEFINITIONS: ServiceDefinition[] = [
  {
    id: "superapp-auth",
    name: "Auth & RBAC",
    shortName: "Auth",
    description: "Manajemen akun pengguna, sesi aktif, role hierarki, service registry, dan matriks izin ABAC.",
    abacKey: null,
    basePath: "/services/superapp-auth",
    homePath: "/services/superapp-auth/home",
    accentColor: "#16324F",
    icon: ShieldCheck,
    menus: [
      { label: "Ringkasan", path: "/services/superapp-auth/home", icon: LayoutGrid, adminOnly: true },
      { label: "Accounts", path: "/services/superapp-auth/accounts", icon: Users, adminOnly: true },
      { label: "Roles", path: "/services/superapp-auth/roles", icon: KeyRound, adminOnly: true },
      { label: "Registry & Permissions", path: "/services/superapp-auth/permissions", icon: Lock, adminOnly: true },
    ],
  },
  {
    id: "sga-profile",
    name: "SGA Profile",
    shortName: "SGA",
    description: "Kelola visi misi SGA, struktur divisi, jabatan hierarki, anggota kabinet, dan agenda event.",
    abacKey: "sga-superapp-profile",
    basePath: "/services/sga-profile",
    homePath: "/services/sga-profile/home",
    accentColor: "#087EA4",
    icon: Building2,
    menus: [
      { label: "Ringkasan", path: "/services/sga-profile/home", icon: LayoutGrid },
      { label: "Missions", path: "/services/sga-profile/missions", icon: Target, resource: "mission", action: "read" },
      { label: "Divisions", path: "/services/sga-profile/divisions", icon: Briefcase, resource: "division", action: "read" },
      { label: "Roles", path: "/services/sga-profile/roles", icon: Layers, resource: "role", action: "read" },
      { label: "Members", path: "/services/sga-profile/members", icon: UserCheck, resource: "member", action: "read" },
      { label: "Events", path: "/services/sga-profile/events", icon: CalendarDays, resource: "event", action: "read" },
    ],
  },
  {
    id: "ukm-profile",
    name: "UKM Profile",
    shortName: "UKM",
    description: "Direktori organisasi & UKM mahasiswa beserta misi, program kerja, pengurus, dan dokumentasi.",
    abacKey: "sga-superapp-ukm-profile",
    basePath: "/services/ukm-profile",
    homePath: "/services/ukm-profile/home",
    accentColor: "#0F766E",
    icon: GraduationCap,
    menus: [
      { label: "Ringkasan", path: "/services/ukm-profile/home", icon: LayoutGrid },
      { label: "Categories", path: "/services/ukm-profile/categories", icon: FolderKanban, resource: "category", action: "read" },
      { label: "UKM Profiles", path: "/services/ukm-profile/profiles", icon: GraduationCap, resource: "profile", action: "read" },
    ],
  },
  {
    id: "cakfest",
    name: "Cakfest",
    shortName: "Cakfest",
    description: "Operasional Cakrawala Festival: kategori, timeline, lomba head2head & judged, skor juri, dan log.",
    abacKey: "sga-superapp-cakfest",
    basePath: "/services/cakfest",
    homePath: "/services/cakfest/home",
    accentColor: "#0369A1",
    icon: Trophy,
    menus: [
      { label: "Ringkasan", path: "/services/cakfest/home", icon: LayoutGrid },
      { label: "Categories", path: "/services/cakfest/categories", icon: FolderKanban, resource: "category", action: "read" },
      { label: "Timelines", path: "/services/cakfest/timelines", icon: Clock, resource: "timeline", action: "read" },
      { label: "Competitions", path: "/services/cakfest/competitions", icon: Swords, resource: "competition", action: "read" },
      { label: "System Logs", path: "/services/cakfest/system-logs", icon: ScrollText, resource: "system_log", action: "read" },
    ],
  },
];

export function getServiceDefinition(id: ServiceId): ServiceDefinition {
  return SERVICE_DEFINITIONS.find((s) => s.id === id) ?? SERVICE_DEFINITIONS[0];
}
