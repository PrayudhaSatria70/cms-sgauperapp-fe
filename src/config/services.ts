import {
  ShieldCheck,
  Building2,
  GraduationCap,
  Trophy,
  LayoutGrid,
  Users,
  KeyRound,
  Lock,
  MonitorSmartphone,
  Layers,
  Target,
  Briefcase,
  UserCheck,
  CalendarDays,
  FolderKanban,
  Clock,
  Swords,
  ScrollText,
  Link2,
  type LucideIcon,
} from "lucide-react";
import type { TranslationBundle } from "@/i18n/translations";

export type ServiceId = "superapp-auth" | "sga-profile" | "ukm-profile" | "cakfest";

export type MenuTranslationKey = keyof TranslationBundle["menus"];

export interface ServiceNavItem {
  labelKey: MenuTranslationKey;
  path: string;
  icon: LucideIcon;
  resource?: string;
  action?: string;
  adminOnly?: boolean;
}

export interface ServiceDefinition {
  id: ServiceId;
  abacKey: string | null; // null = system role === "admin" (apps/auth)
  basePath: string;
  homePath: string;
  accentColor: string;
  icon: LucideIcon;
  hidden?: boolean;
  menus: ServiceNavItem[];
}

export const SERVICE_DEFINITIONS: ServiceDefinition[] = [
  {
    id: "superapp-auth",
    abacKey: null,
    basePath: "/services/superapp-auth",
    homePath: "/services/superapp-auth/home",
    accentColor: "#004354",
    icon: ShieldCheck,
    menus: [
      { labelKey: "overview", path: "/services/superapp-auth/home", icon: LayoutGrid, adminOnly: true },
      { labelKey: "accounts", path: "/services/superapp-auth/accounts", icon: Users, adminOnly: true },
      { labelKey: "accessBinding", path: "/services/superapp-auth/access-binding", icon: Link2, adminOnly: true },
      { labelKey: "roles", path: "/services/superapp-auth/roles", icon: KeyRound, adminOnly: true },
      { labelKey: "registryPermissions", path: "/services/superapp-auth/permissions", icon: Lock, adminOnly: true },
      { labelKey: "sessions", path: "/services/superapp-auth/sessions", icon: MonitorSmartphone, adminOnly: true },
    ],
  },
  {
    id: "sga-profile",
    abacKey: "sga-superapp-profile",
    basePath: "/services/sga-profile",
    homePath: "/services/sga-profile/home",
    accentColor: "#00718b",
    icon: Building2,
    hidden: true,
    menus: [
      { labelKey: "overview", path: "/services/sga-profile/home", icon: LayoutGrid },
      { labelKey: "missions", path: "/services/sga-profile/missions", icon: Target, resource: "mission", action: "read" },
      { labelKey: "divisions", path: "/services/sga-profile/divisions", icon: Briefcase, resource: "division", action: "read" },
      { labelKey: "roles", path: "/services/sga-profile/roles", icon: Layers, resource: "role", action: "read" },
      { labelKey: "members", path: "/services/sga-profile/members", icon: UserCheck, resource: "member", action: "read" },
      { labelKey: "events", path: "/services/sga-profile/events", icon: CalendarDays, resource: "event", action: "read" },
    ],
  },
  {
    id: "ukm-profile",
    abacKey: "sga-superapp-ukm-profile",
    basePath: "/services/ukm-profile",
    homePath: "/services/ukm-profile/home",
    accentColor: "#005B70",
    icon: GraduationCap,
    hidden: true,
    menus: [
      { labelKey: "overview", path: "/services/ukm-profile/home", icon: LayoutGrid },
      { labelKey: "categories", path: "/services/ukm-profile/categories", icon: FolderKanban, resource: "category", action: "read" },
      { labelKey: "ukmProfiles", path: "/services/ukm-profile/profiles", icon: GraduationCap, resource: "profile", action: "read" },
    ],
  },
  {
    id: "cakfest",
    abacKey: "sga-superapp-cakfest",
    basePath: "/services/cakfest",
    homePath: "/services/cakfest/home",
    accentColor: "#0284A8",
    icon: Trophy,
    hidden: true,
    menus: [
      { labelKey: "overview", path: "/services/cakfest/home", icon: LayoutGrid },
      { labelKey: "categories", path: "/services/cakfest/categories", icon: FolderKanban, resource: "category", action: "read" },
      { labelKey: "timelines", path: "/services/cakfest/timelines", icon: Clock, resource: "timeline", action: "read" },
      { labelKey: "competitions", path: "/services/cakfest/competitions", icon: Swords, resource: "competition", action: "read" },
      { labelKey: "systemLogs", path: "/services/cakfest/system-logs", icon: ScrollText, resource: "system_log", action: "read" },
    ],
  },
];

export const VISIBLE_SERVICE_DEFINITIONS = SERVICE_DEFINITIONS.filter((s) => !s.hidden);

export function getServiceDefinition(id: ServiceId): ServiceDefinition {
  return SERVICE_DEFINITIONS.find((s) => s.id === id) ?? SERVICE_DEFINITIONS[0];
}
