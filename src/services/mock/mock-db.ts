import { newId, type PaginationMeta, type ServicesAccessMap } from "@/contracts/common";
import type {
  AccessBindingEntity,
  ActionEntity,
  ActiveSessionEntity,
  AuthUser,
  ResourceEntity,
  RoleEntity,
  RolePermissionEntity,
  ServiceEntity,
  UserRoleEntity,
} from "@/contracts/auth";
import type { SgaDivision, SgaEvent, SgaMember, SgaMission, SgaRole } from "@/contracts/sga-profile";
import type {
  UkmActivity,
  UkmCategory,
  UkmManagement,
  UkmMission,
  UkmProfile,
  UkmProgram,
} from "@/contracts/ukm-profile";
import type {
  CakfestCategory,
  CakfestCompetition,
  CakfestContestant,
  CakfestContestantEvent,
  CakfestMatch,
  CakfestMatchEvent,
  CakfestStage,
  CakfestSystemLog,
  CakfestTeam,
  CakfestTeamMember,
  CakfestTimeline,
} from "@/contracts/cakfest";

const STORAGE_KEY = "sga_cms_mock_db_v7";

export interface MockDbState {
  currentUserId: string | null;
  users: Array<AuthUser & { password: string }>;
  roles: RoleEntity[];
  services: ServiceEntity[];
  resources: ResourceEntity[];
  actions: ActionEntity[];
  rolePermissions: RolePermissionEntity[];
  userRoles: UserRoleEntity[];
  accessBindings: AccessBindingEntity[];
  sessions: ActiveSessionEntity[];

  sgaMissions: SgaMission[];
  sgaDivisions: SgaDivision[];
  sgaRoles: SgaRole[];
  sgaMembers: SgaMember[];
  sgaEvents: SgaEvent[];

  ukmCategories: UkmCategory[];
  ukmProfiles: UkmProfile[];
  ukmMissions: UkmMission[];
  ukmPrograms: UkmProgram[];
  ukmManagements: UkmManagement[];
  ukmActivities: UkmActivity[];

  cakfestCategories: CakfestCategory[];
  cakfestTimelines: CakfestTimeline[];
  cakfestCompetitions: CakfestCompetition[];
  cakfestStages: CakfestStage[];
  cakfestTeams: CakfestTeam[];
  cakfestTeamMembers: CakfestTeamMember[];
  cakfestMatches: CakfestMatch[];
  cakfestMatchEvents: CakfestMatchEvent[];
  cakfestContestants: CakfestContestant[];
  cakfestContestantEvents: CakfestContestantEvent[];
  cakfestSystemLogs: CakfestSystemLog[];
}

function svgPlaceholder(label: string, bg = "#16324F", fg = "#DDF3F8"): string {
  const safe = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200"><rect width="320" height="200" rx="16" fill="${bg}"/><circle cx="275" cy="35" r="55" fill="#087EA4" fill-opacity="0.35"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" fill="${fg}" font-family="sans-serif" font-size="18" font-weight="700">${label}</text></svg>`,
  );
  return `data:image/svg+xml;utf8,${safe}`;
}

export function createSeedState(): MockDbState {
  const now = new Date().toISOString();

  // Fixed deterministic UUIDv7-format IDs for stable seed relationships
  const svcSgaId = "01950000-0000-7000-8000-000000000101";
  const svcUkmId = "01950000-0000-7000-8000-000000000102";
  const svcCakId = "01950000-0000-7000-8000-000000000103";

  const actRead = "01950000-0000-7000-8000-000000000201";
  const actCreate = "01950000-0000-7000-8000-000000000202";
  const actUpdate = "01950000-0000-7000-8000-000000000203";
  const actDelete = "01950000-0000-7000-8000-000000000204";

  const roleAdmin = "01950000-0000-7000-8000-000000000301";
  const roleUser = "01950000-0000-7000-8000-000000000302";
  const roleServiceAccount = "01950000-0000-7000-8000-000000000303";

  const userAdminId = "01950000-0000-7000-8000-000000000401";
  const userSgaId = "01950000-0000-7000-8000-000000000402";
  const userUkmId = "01950000-0000-7000-8000-000000000403";
  const userJudgeId = "01950000-0000-7000-8000-000000000404";

  const services: ServiceEntity[] = [
    { id: svcSgaId, name: "sga-superapp-profile", description: "Layanan profil organisasi SGA Cakrawala", createdAt: now },
    { id: svcUkmId, name: "sga-superapp-ukm-profile", description: "Layanan direktori & profil UKM kampus", createdAt: now },
    { id: svcCakId, name: "sga-superapp-cakfest", description: "Layanan kompetisi & festival Cakfest", createdAt: now },
  ];

  const actions: ActionEntity[] = [
    { id: actRead, name: "read", description: "Membaca data", createdAt: now },
    { id: actCreate, name: "create", description: "Membuat data baru", createdAt: now },
    { id: actUpdate, name: "update", description: "Memperbarui data", createdAt: now },
    { id: actDelete, name: "delete", description: "Menghapus data", createdAt: now },
  ];

  const sgaResourceNames = ["mission", "division", "role", "member", "event"];
  const ukmResourceNames = ["category", "profile", "mission", "program", "management", "activity", "storage"];
  const cakfestResourceNames = [
    "category",
    "competition",
    "timeline",
    "stage",
    "team",
    "team_member",
    "match",
    "match_event",
    "contestant",
    "contestant_event",
    "system_log",
    "storage",
  ];

  const resources: ResourceEntity[] = [
    ...sgaResourceNames.map((name, i) => ({
      id: `01950000-0000-7000-8100-00000000000${i + 1}`,
      serviceId: svcSgaId,
      name,
      description: `Resource ${name} pada SGA Profile`,
      createdAt: now,
    })),
    ...ukmResourceNames.map((name, i) => ({
      id: `01950000-0000-7000-8200-00000000000${i + 1}`,
      serviceId: svcUkmId,
      name,
      description: `Resource ${name} pada UKM Profile`,
      createdAt: now,
    })),
    ...cakfestResourceNames.map((name, i) => ({
      id: `01950000-0000-7000-8300-0000000000${String(i + 1).padStart(2, "0")}`,
      serviceId: svcCakId,
      name,
      description: `Resource ${name} pada Cakfest`,
      createdAt: now,
    })),
  ];

  const roles: RoleEntity[] = [
    { id: roleAdmin, name: "admin", systemRole: "admin", description: "Administrator penuh untuk seluruh layanan dan konfigurasi CMS", status: "approved", createdAt: now },
    { id: roleUser, name: "user", systemRole: "user", description: "Pengguna operasional terlingkup untuk pengelolaan konten layanan", status: "approved", createdAt: now },
    { id: roleServiceAccount, name: "service account", systemRole: "service account", description: "Akun layanan administratif lintas divisi & service", status: "approved", createdAt: now },
  ];

  const rolePermissions: RolePermissionEntity[] = [];
  const addPerms = (roleId: string, serviceId: string, resList: string[], actIds: string[]) => {
    for (const resName of resList) {
      const res = resources.find((r) => r.serviceId === serviceId && r.name === resName);
      if (!res) continue;
      for (const actionId of actIds) {
        rolePermissions.push({
          id: newId(),
          roleId,
          serviceId,
          resourceId: res.id,
          actionId,
          createdAt: now,
        });
      }
    }
  };

  // Admin & Service Account get full permissions
  for (const fullRole of [roleAdmin, roleServiceAccount]) {
    addPerms(fullRole, svcSgaId, sgaResourceNames, [actRead, actCreate, actUpdate, actDelete]);
    addPerms(fullRole, svcUkmId, ukmResourceNames, [actRead, actCreate, actUpdate, actDelete]);
    addPerms(fullRole, svcCakId, cakfestResourceNames.filter((r) => r !== "system_log"), [actRead, actCreate, actUpdate, actDelete]);
    addPerms(fullRole, svcCakId, ["system_log"], [actRead]);
  }

  // User gets scoped operational permissions
  addPerms(roleUser, svcSgaId, sgaResourceNames, [actRead, actCreate, actUpdate]);
  addPerms(roleUser, svcUkmId, ukmResourceNames, [actRead, actCreate, actUpdate, actDelete]);
  addPerms(
    roleUser,
    svcCakId,
    ["category", "competition", "timeline", "stage", "team", "team_member", "match", "match_event", "contestant", "contestant_event", "storage"],
    [actRead, actCreate, actUpdate],
  );
  addPerms(roleUser, svcCakId, ["system_log"], [actRead]);

  const users: Array<AuthUser & { password: string }> = [
    {
      id: userAdminId,
      name: "Sandhy Super Admin",
      email: "admin@sga-cakrawala.org",
      password: "Password123!",
      role: "admin",
      division: "Executive Board",
      banned: false,
      createdAt: now,
    },
    {
      id: userSgaId,
      name: "Nadia Editor SGA",
      email: "sga.editor@sga-cakrawala.org",
      password: "Password123!",
      role: "user",
      division: "Media And Information",
      banned: false,
      createdAt: now,
    },
    {
      id: userUkmId,
      name: "Raka Koordinator UKM",
      email: "ukm.coord@sga-cakrawala.org",
      password: "Password123!",
      role: "user",
      division: "UKM Development",
      banned: false,
      createdAt: now,
    },
    {
      id: userJudgeId,
      name: "Dimas Panitia Cakfest",
      email: "panitia.cakfest@sga-cakrawala.org",
      password: "Password123!",
      role: "user",
      division: "Research And Technology",
      banned: false,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-8000-000000000405",
      name: "Auth Service Admin",
      email: "authserviceadmin@sga-cakrawala.org",
      password: "Password123!",
      role: "service account",
      division: "Executive Board",
      banned: false,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-8000-000000000406",
      name: "Cakfest Service Account",
      email: "cakfest@sga-cakrawala.org",
      password: "Password123!",
      role: "service account",
      division: "Research And Technology",
      banned: false,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-8000-000000000407",
      name: "SGA Profile Service Account",
      email: "sgaprofile@gmail.com",
      password: "Password123!",
      role: "service account",
      division: "Executive Board",
      banned: false,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-8000-000000000408",
      name: "Media Service Account",
      email: "media@cakrawala.com",
      password: "Password123!",
      role: "service account",
      division: "Media And Information",
      banned: false,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-8000-000000000409",
      name: "Public Relations Service Account",
      email: "pr@cakrawala.com",
      password: "Password123!",
      role: "service account",
      division: "Public And Community Relations",
      banned: false,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-8000-000000000410",
      name: "ICD Service Account",
      email: "icd@cakrawala.com",
      password: "Password123!",
      role: "service account",
      division: "Intellectual And Career Development",
      banned: false,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-8000-000000000411",
      name: "BNP Service Account",
      email: "bnp@cakrawala.com",
      password: "Password123!",
      role: "service account",
      division: "Business And Partnership",
      banned: false,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-8000-000000000412",
      name: "Advo Service Account",
      email: "advo@cakrawala.com",
      password: "Password123!",
      role: "service account",
      division: "Student Advocacy And Welfare",
      banned: false,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-8000-000000000413",
      name: "UKM Service Account",
      email: "ukm@cakrawala.com",
      password: "Password123!",
      role: "service account",
      division: "UKM Development",
      banned: false,
      createdAt: now,
    },
  ];

  const serviceAccountUserIds = [
    "01950000-0000-7000-8000-000000000405",
    "01950000-0000-7000-8000-000000000406",
    "01950000-0000-7000-8000-000000000407",
    "01950000-0000-7000-8000-000000000408",
    "01950000-0000-7000-8000-000000000409",
    "01950000-0000-7000-8000-000000000410",
    "01950000-0000-7000-8000-000000000411",
    "01950000-0000-7000-8000-000000000412",
    "01950000-0000-7000-8000-000000000413",
  ];

  const userRoles: UserRoleEntity[] = [
    { userId: userAdminId, roleId: roleAdmin, createdAt: now },
    { userId: userSgaId, roleId: roleUser, createdAt: now },
    { userId: userUkmId, roleId: roleUser, createdAt: now },
    { userId: userJudgeId, roleId: roleUser, createdAt: now },
    ...serviceAccountUserIds.map((uid) => ({ userId: uid, roleId: roleServiceAccount, createdAt: now })),
  ];

  const accessBindings: AccessBindingEntity[] = [
    { id: "01950000-0000-7000-8a10-000000000001", roleId: roleAdmin, serviceId: svcSgaId, status: "approved", note: "Akses penuh Administrator", updatedBy: "Sandhy Super Admin", updatedAt: now },
    { id: "01950000-0000-7000-8a10-000000000002", roleId: roleAdmin, serviceId: svcUkmId, status: "approved", note: "Akses penuh Administrator", updatedBy: "Sandhy Super Admin", updatedAt: now },
    { id: "01950000-0000-7000-8a10-000000000003", roleId: roleAdmin, serviceId: svcCakId, status: "approved", note: "Akses penuh Administrator", updatedBy: "Sandhy Super Admin", updatedAt: now },
    { id: "01950000-0000-7000-8a10-000000000004", roleId: roleUser, serviceId: svcSgaId, status: "approved", note: "Disetujui untuk pengelolaan profil SGA", updatedBy: "Sandhy Super Admin", updatedAt: now },
    { id: "01950000-0000-7000-8a10-000000000005", roleId: roleUser, serviceId: svcUkmId, status: "approved", note: "Disetujui untuk direktori UKM aktif", updatedBy: "Sandhy Super Admin", updatedAt: now },
    { id: "01950000-0000-7000-8a10-000000000006", roleId: roleUser, serviceId: svcCakId, status: "approved", note: "Operasional pertandingan & juri Cakfest", updatedBy: "Sandhy Super Admin", updatedAt: now },
    { id: "01950000-0000-7000-8a10-000000000007", roleId: roleServiceAccount, serviceId: svcSgaId, status: "approved", note: "Service Account akses penuh", updatedBy: "Sandhy Super Admin", updatedAt: now },
    { id: "01950000-0000-7000-8a10-000000000008", roleId: roleServiceAccount, serviceId: svcUkmId, status: "approved", note: "Service Account akses penuh", updatedBy: "Sandhy Super Admin", updatedAt: now },
    { id: "01950000-0000-7000-8a10-000000000009", roleId: roleServiceAccount, serviceId: svcCakId, status: "approved", note: "Service Account akses penuh", updatedBy: "Sandhy Super Admin", updatedAt: now },
  ];

  const sessions: ActiveSessionEntity[] = [
    {
      id: "01950000-0000-7000-8b00-000000000001",
      token: `mock-token-${userAdminId}`,
      userId: userAdminId,
      ipAddress: "103.147.8.21",
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36",
      city: "Jakarta",
      country: "ID",
      timezone: "Asia/Jakarta",
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "01950000-0000-7000-8b00-000000000002",
      token: "mock-token-admin-mobile-01",
      userId: userAdminId,
      ipAddress: "182.253.120.44",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1",
      city: "Tangerang",
      country: "ID",
      timezone: "Asia/Jakarta",
      createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 18 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "01950000-0000-7000-8b00-000000000003",
      token: `mock-token-${userSgaId}`,
      userId: userSgaId,
      ipAddress: "114.122.45.19",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) Chrome/131.0 Safari/537.36",
      city: "Jakarta",
      country: "ID",
      timezone: "Asia/Jakarta",
      createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "01950000-0000-7000-8b00-000000000004",
      token: "mock-token-01950000-0000-7000-8000-000000000405",
      userId: "01950000-0000-7000-8000-000000000405",
      ipAddress: "10.0.12.8",
      userAgent: "Cloudflare-Worker-Client/1.0 (auth-automation)",
      city: "Singapore",
      country: "SG",
      timezone: "Asia/Singapore",
      createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "01950000-0000-7000-8b00-000000000005",
      token: "mock-token-01950000-0000-7000-8000-000000000406",
      userId: "01950000-0000-7000-8000-000000000406",
      ipAddress: "10.0.12.14",
      userAgent: "SGA-Service-Bot/2.1 (cakfest-sync)",
      city: "Jakarta",
      country: "ID",
      timezone: "Asia/Jakarta",
      createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
    },
  ];

  // --- SGA Profile Seed (snake_case) ---
  const divRistekId = "01950000-0000-7000-8400-000000000001";
  const divAcaraId = "01950000-0000-7000-8400-000000000002";
  const divIntId = "01950000-0000-7000-8400-000000000003";

  const rolePresId = "01950000-0000-7000-8500-000000000001";
  const roleKadivId = "01950000-0000-7000-8500-000000000002";
  const roleStaffId = "01950000-0000-7000-8500-000000000003";

  const sgaDivisions: SgaDivision[] = [
    { id: divRistekId, name: "Riset & Teknologi", created_at: now, updated_at: now },
    { id: divAcaraId, name: "Manajemen Acara & Kreatif", created_at: now, updated_at: now },
    { id: divIntId, name: "Hubungan Eksternal & Kemitraan", created_at: now, updated_at: now },
  ];

  const sgaRoles: SgaRole[] = [
    { id: rolePresId, name: "President", hierarchy_level: 0, created_at: now, updated_at: now },
    { id: roleKadivId, name: "Kepala Divisi", hierarchy_level: 2, created_at: now, updated_at: now },
    { id: roleStaffId, name: "Staff Ahli", hierarchy_level: 4, created_at: now, updated_at: now },
  ];

  const sgaMissions: SgaMission[] = [
    {
      id: "01950000-0000-7000-8600-000000000001",
      title: "Transformasi Digital Kemahasiswaan",
      description: "Menyatukan layanan UKM, event, dan tata kelola organisasi melalui ekosistem SuperApp.",
      display_order: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: "01950000-0000-7000-8600-000000000002",
      title: "Kolaborasi Lintas Unit Kegiatan",
      description: "Mendorong sinergi program kerja strategis antar UKM dan divisi di Universitas Cakrawala.",
      display_order: 2,
      created_at: now,
      updated_at: now,
    },
  ];

  const sgaMembers: SgaMember[] = [
    {
      id: "01950000-0000-7000-8700-000000000001",
      fullname: "Arya Pratama",
      division_id: divRistekId,
      role_id: rolePresId,
      linkedin_url: "https://linkedin.com/in/aryapratama",
      image_path: svgPlaceholder("AP", "#16324F", "#DDF3F8"),
      created_at: now,
      updated_at: now,
    },
    {
      id: "01950000-0000-7000-8700-000000000002",
      fullname: "Keisha Putri Wijaya",
      division_id: divAcaraId,
      role_id: roleKadivId,
      linkedin_url: "https://linkedin.com/in/keishapw",
      image_path: svgPlaceholder("KP", "#087EA4", "#FFFFFF"),
      created_at: now,
      updated_at: now,
    },
    {
      id: "01950000-0000-7000-8700-000000000003",
      fullname: "Bagas Santoso",
      division_id: divRistekId,
      role_id: roleStaffId,
      linkedin_url: null,
      image_path: svgPlaceholder("BS", "#0F766E", "#FFFFFF"),
      created_at: now,
      updated_at: now,
    },
  ];

  const sgaEvents: SgaEvent[] = [
    {
      id: "01950000-0000-7000-8800-000000000001",
      name: "Cakrawala Grand Summit 2027",
      description: "Forum kepemimpinan mahasiswa tahunan menghadirkan pembicara teknologi & industri.",
      start_date: "2027-02-14T09:00:00.000Z",
      end_date: "2027-02-15T17:00:00.000Z",
      location: "Auditorium Utama Universitas Cakrawala",
      status: "coming soon",
      logo_path: svgPlaceholder("GRAND SUMMIT", "#16324F", "#DDF3F8"),
      registration_link: "https://sga-cakrawala.org/events/grand-summit",
      created_at: now,
      updated_at: now,
    },
    {
      id: "01950000-0000-7000-8800-000000000002",
      name: "SGA Open Recruitment Batch IV",
      description: "Penerimaan anggota baru kabinet SGA lintas divisi.",
      start_date: "2026-12-10T08:00:00.000Z",
      end_date: "2026-12-28T23:59:00.000Z",
      location: "Kampus Cakrawala & Online",
      status: "ongoing",
      logo_path: svgPlaceholder("OPREC IV", "#087EA4", "#FFFFFF"),
      registration_link: "https://sga-cakrawala.org/oprec",
      created_at: now,
      updated_at: now,
    },
  ];

  // --- UKM Profile Seed (camelCase) ---
  const ukmCatTechId = "01950000-0000-7000-8900-000000000001";
  const ukmCatSportId = "01950000-0000-7000-8900-000000000002";
  const ukmCatArtId = "01950000-0000-7000-8900-000000000003";

  const ukmCategories: UkmCategory[] = [
    { id: ukmCatTechId, name: "Teknologi & Penalaran", createdAt: now, updatedAt: now },
    { id: ukmCatSportId, name: "Olahraga & E-Sports", createdAt: now, updatedAt: now },
    { id: ukmCatArtId, name: "Seni & Budaya", createdAt: now, updatedAt: now },
  ];

  const ukmTechProfileId = "01950000-0000-7000-8a00-000000000001";
  const ukmBasketProfileId = "01950000-0000-7000-8a00-000000000002";

  const ukmProfiles: UkmProfile[] = [
    {
      id: ukmTechProfileId,
      name: "Cakrawala Dev Community (CDC)",
      description: "Komunitas pengembang software, AI, dan produk digital mahasiswa Cakrawala.",
      vision: "Mencetak engineer berdampak melalui proyek terbuka dan kompetisi teknologi nasional.",
      membersCount: 142,
      coverImageUrl: svgPlaceholder("CDC COVER", "#16324F", "#DDF3F8"),
      logoUrl: svgPlaceholder("CDC", "#087EA4", "#FFFFFF"),
      instagramUrl: "https://instagram.com/cdc.cakrawala",
      whatsappUrl: "https://wa.me/6281234567890",
      registrationLink: "https://cdc.sga-cakrawala.org/join",
      organizationCategoryId: ukmCatTechId,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: ukmBasketProfileId,
      name: "Cakrawala Basketball Club",
      description: "Unit kegiatan mahasiswa olahraga bola basket putra dan putri.",
      vision: "Menjunjung sportivitas dan prestasi di liga antar-universitas.",
      membersCount: 68,
      coverImageUrl: svgPlaceholder("BASKET COVER", "#0F766E", "#FFFFFF"),
      logoUrl: svgPlaceholder("CBC", "#16324F", "#DDF3F8"),
      instagramUrl: "https://instagram.com/cbc.cakrawala",
      whatsappUrl: null,
      registrationLink: "https://sga-cakrawala.org/ukm/basket",
      organizationCategoryId: ukmCatSportId,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const ukmMissions: UkmMission[] = [
    {
      id: "01950000-0000-7000-8b00-000000000001",
      content: "Menyelenggarakan study jam mingguan Fullstack, Cloud, dan UI/UX.",
      displayOrder: 1,
      organizationProfileId: ukmTechProfileId,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "01950000-0000-7000-8b00-000000000002",
      content: "Mengirimkan delegasi hackathon minimal 4 tim tiap semester.",
      displayOrder: 2,
      organizationProfileId: ukmTechProfileId,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const ukmPrograms: UkmProgram[] = [
    {
      id: "01950000-0000-7000-8c00-000000000001",
      title: "Cakrawala Coding Weekly",
      name: "Coding Weekly",
      description: "Kelas praktik pengembangan web & cloud workers bersama mentor alumni.",
      period: "Weekly",
      note: "Setiap Jumat pukul 16.00 WIB di Lab 302",
      organizationProfileId: ukmTechProfileId,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const ukmManagements: UkmManagement[] = [
    {
      id: "01950000-0000-7000-8d00-000000000001",
      name: "Fajar Ramadhan",
      division: "Badan Pengurus Harian",
      position: "Ketua Umum",
      organizationProfileId: ukmTechProfileId,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "01950000-0000-7000-8d00-000000000002",
      name: "Siti Nurhaliza",
      division: "Kurikulum & Riset",
      position: "Koordinator Mentor",
      organizationProfileId: ukmTechProfileId,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const ukmActivities: UkmActivity[] = [
    {
      id: "01950000-0000-7000-8e00-000000000001",
      title: "Hackathon Internal Cakrawala",
      description: "Kompetisi 24 jam membangun solusi digital kampus.",
      activityDate: "2026-11-18",
      activityPhotoUrl: svgPlaceholder("HACKATHON", "#087EA4", "#FFFFFF"),
      organizationProfileId: ukmTechProfileId,
      createdAt: now,
      updatedAt: now,
    },
  ];

  // --- Cakfest Seed (camelCase) ---
  const cfCatSportId = "01950000-0000-7000-9000-000000000001";
  const cfCatCreativeId = "01950000-0000-7000-9000-000000000002";

  const cakfestCategories: CakfestCategory[] = [
    { id: cfCatSportId, name: "Turnamen Olahraga & E-Sports", createdAt: now, updatedAt: now },
    { id: cfCatCreativeId, name: "Inovasi & Karya Ilmiah", createdAt: now, updatedAt: now },
  ];

  const cakfestTimelines: CakfestTimeline[] = [
    {
      id: "01950000-0000-7000-9100-000000000001",
      title: "Pembukaan & Technical Meeting",
      description: "Pengambilan nomor urut peserta dan verifikasi berkas.",
      startDate: "2027-01-10T08:30:00.000Z",
      endDate: "2027-01-10T13:00:00.000Z",
      location: "Student Center Lt. 2",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "01950000-0000-7000-9100-000000000002",
      title: "Grand Final & Closing Ceremony",
      description: "Babak puncak dan penyerahan piala bergilir Cakfest.",
      startDate: "2027-01-24T13:00:00.000Z",
      endDate: "2027-01-24T21:00:00.000Z",
      location: "GOR Universitas Cakrawala",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const compFutsalId = "01950000-0000-7000-9200-000000000001";
  const compPitchId = "01950000-0000-7000-9200-000000000002";

  const cakfestCompetitions: CakfestCompetition[] = [
    {
      id: compFutsalId,
      title: "Cakfest Futsal Cup 2027",
      subtitle: "Turnamen Futsal Antar Fakultas & SMA Se-Jabodetabek",
      description: "Kompetisi sistem gugur dan fase grup (head-to-head).",
      totalPrize: 15000000,
      registrationPrice: 350000,
      registrationUrl: "https://cakfest.sga-cakrawala.org/daftar/futsal",
      guideUrl: "https://cakfest.sga-cakrawala.org/guide/futsal.pdf",
      coverUrl: svgPlaceholder("FUTSAL CUP", "#16324F", "#DDF3F8"),
      categoryId: cfCatSportId,
      scoringType: "head2head",
      maxQuota: 16,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: compPitchId,
      title: "Cakfest Startup Pitching",
      subtitle: "Kompetisi Ide Bisnis Digital Mahasiswa",
      description: "Dinilai langsung oleh panel juri industri (judged scoring).",
      totalPrize: 20000000,
      registrationPrice: 150000,
      registrationUrl: "https://cakfest.sga-cakrawala.org/daftar/pitching",
      guideUrl: "https://cakfest.sga-cakrawala.org/guide/pitching.pdf",
      coverUrl: svgPlaceholder("STARTUP PITCH", "#087EA4", "#FFFFFF"),
      categoryId: cfCatCreativeId,
      scoringType: "judged",
      maxQuota: 20,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const stageFutsalSemi = "01950000-0000-7000-9300-000000000001";
  const stageFutsalFinal = "01950000-0000-7000-9300-000000000002";
  const stagePitchElim = "01950000-0000-7000-9300-000000000003";
  const stagePitchFinal = "01950000-0000-7000-9300-000000000004";

  const cakfestStages: CakfestStage[] = [
    { id: stageFutsalSemi, competitionId: compFutsalId, name: "Semifinal", order: 1, createdAt: now, updatedAt: now },
    { id: stageFutsalFinal, competitionId: compFutsalId, name: "Final", order: 2, createdAt: now, updatedAt: now },
    { id: stagePitchElim, competitionId: compPitchId, name: "Penyisihan Deck", order: 1, createdAt: now, updatedAt: now },
    { id: stagePitchFinal, competitionId: compPitchId, name: "Final Live Pitch", order: 2, createdAt: now, updatedAt: now },
  ];

  const teamAlphaId = "01950000-0000-7000-9400-000000000001";
  const teamBetaId = "01950000-0000-7000-9400-000000000002";

  const cakfestTeams: CakfestTeam[] = [
    {
      id: teamAlphaId,
      competitionId: compFutsalId,
      teamName: "Teknik United FC",
      institutionName: "Fakultas Teknik Cakrawala",
      leaderPhone: "081299887766",
      leaderEmail: "captain.teknik@cakrawala.ac.id",
      logoUrl: svgPlaceholder("TUFC", "#16324F", "#DDF3F8"),
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: teamBetaId,
      competitionId: compFutsalId,
      teamName: "Ekonomi Strikers",
      institutionName: "Fakultas Ekonomi & Bisnis",
      leaderPhone: "081355443322",
      leaderEmail: "strikers@cakrawala.ac.id",
      logoUrl: svgPlaceholder("EKO", "#087EA4", "#FFFFFF"),
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const cakfestTeamMembers: CakfestTeamMember[] = [
    {
      id: "01950000-0000-7000-9500-000000000001",
      teamId: teamAlphaId,
      memberName: "Ilham Saputra",
      role: "leader",
      studentIdNumber: "2024101001",
      idCardProofUrl: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "01950000-0000-7000-9500-000000000002",
      teamId: teamAlphaId,
      memberName: "Rendra Mahendra",
      role: "core",
      studentIdNumber: "2024101042",
      idCardProofUrl: null,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const matchOneId = "01950000-0000-7000-9600-000000000001";
  const cakfestMatches: CakfestMatch[] = [
    {
      id: matchOneId,
      competitionId: compFutsalId,
      stageId: stageFutsalSemi,
      leftTeamId: teamAlphaId,
      rightTeamId: teamBetaId,
      winnerTeamId: null,
      startTime: "2027-01-18T14:00:00.000Z",
      endTime: "2027-01-18T15:00:00.000Z",
      location: "Lapangan Futsal GOR A",
      status: "ongoing",
      result: null,
      leftScore: 2,
      rightScore: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const cakfestMatchEvents: CakfestMatchEvent[] = [
    {
      id: "01950000-0000-7000-9700-000000000001",
      matchId: matchOneId,
      minute: 12,
      teamContext: "left",
      detail: "Gol tendangan bebas Ilham Saputra",
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-9700-000000000002",
      matchId: matchOneId,
      minute: 24,
      teamContext: "right",
      detail: "Gol balasan dari serangan balik",
      createdAt: now,
    },
  ];

  const contestant1Id = "01950000-0000-7000-9800-000000000001";
  const contestant2Id = "01950000-0000-7000-9800-000000000002";

  const cakfestContestants: CakfestContestant[] = [
    {
      id: contestant1Id,
      competitionId: compPitchId,
      stageId: stagePitchFinal,
      fullname: "Tim Agritech Nusantara",
      phone: "081211223344",
      email: "agritech@cakrawala.ac.id",
      studentIdNumber: "2023102011",
      idCardProofUrl: null,
      totalScore: 88,
      finalRank: 1,
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: contestant2Id,
      competitionId: compPitchId,
      stageId: stagePitchFinal,
      fullname: "Tim EduAI Cerdas",
      phone: "081299001122",
      email: "eduai@cakrawala.ac.id",
      studentIdNumber: "2023102088",
      idCardProofUrl: null,
      totalScore: 82,
      finalRank: 2,
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const cakfestContestantEvents: CakfestContestantEvent[] = [
    {
      id: "01950000-0000-7000-9900-000000000001",
      contestantId: contestant1Id,
      stageId: stagePitchFinal,
      judgeUserId: userJudgeId,
      value: 90,
      type: "plus",
      detail: "Validasi pasar dan model bisnis sangat kuat",
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-9900-000000000002",
      contestantId: contestant1Id,
      stageId: stagePitchFinal,
      judgeUserId: userJudgeId,
      value: 2,
      type: "minus",
      detail: "Penalti waktu presentasi melebihi 30 detik",
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-9900-000000000003",
      contestantId: contestant2Id,
      stageId: stagePitchFinal,
      judgeUserId: userJudgeId,
      value: 82,
      type: "plus",
      detail: "Demo produk interaktif berjalan lancar",
      createdAt: now,
    },
  ];

  const cakfestSystemLogs: CakfestSystemLog[] = [
    {
      id: "01950000-0000-7000-9a00-000000000001",
      eventDetail: "Match 'Teknik United FC vs Ekonomi Strikers' dibuat pada babak Semifinal",
      actorUserId: userAdminId,
      createdAt: now,
    },
    {
      id: "01950000-0000-7000-9a00-000000000002",
      eventDetail: "Penilaian juri (+90) ditambahkan ke peserta 'Tim Agritech Nusantara'",
      actorUserId: userJudgeId,
      createdAt: now,
    },
  ];

  return {
    currentUserId: userAdminId,
    users,
    roles,
    services,
    resources,
    actions,
    rolePermissions,
    userRoles,
    accessBindings,
    sessions,
    sgaMissions,
    sgaDivisions,
    sgaRoles,
    sgaMembers,
    sgaEvents,
    ukmCategories,
    ukmProfiles,
    ukmMissions,
    ukmPrograms,
    ukmManagements,
    ukmActivities,
    cakfestCategories,
    cakfestTimelines,
    cakfestCompetitions,
    cakfestStages,
    cakfestTeams,
    cakfestTeamMembers,
    cakfestMatches,
    cakfestMatchEvents,
    cakfestContestants,
    cakfestContestantEvents,
    cakfestSystemLogs,
  };
}

let memoryFallback: MockDbState | null = null;

export function readMockDb(): MockDbState {
  if (typeof window === "undefined" || !window.localStorage) {
    if (!memoryFallback) memoryFallback = createSeedState();
    return memoryFallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as MockDbState;
  } catch {
    const seed = createSeedState();
    return seed;
  }
}

export function writeMockDb(next: MockDbState): void {
  memoryFallback = next;
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
}

export function updateMockDb<T>(mutator: (db: MockDbState) => T): T {
  const db = readMockDb();
  const result = mutator(db);
  writeMockDb(db);
  return result;
}

export function resetMockDb(): MockDbState {
  const seed = createSeedState();
  writeMockDb(seed);
  return seed;
}

/**
 * Menghitung map `X-Services-Access` dari `user_role` + `role_permission`,
 * dengan syarat role berstatus "approved" dan accessBinding (Role <-> Service) berstatus "approved".
 */
export function buildServicesAccessForUser(db: MockDbState, userId: string): ServicesAccessMap {
  const approvedRoleIds = new Set(
    db.roles.filter((r) => r.status === "approved").map((r) => r.id),
  );
  const assignedRoleIds = db.userRoles
    .filter((ur) => ur.userId === userId && approvedRoleIds.has(ur.roleId))
    .map((ur) => ur.roleId);
  const access: ServicesAccessMap = {};

  for (const rp of db.rolePermissions) {
    if (!assignedRoleIds.includes(rp.roleId)) continue;
    const binding = db.accessBindings.find(
      (b) => b.roleId === rp.roleId && b.serviceId === rp.serviceId,
    );
    if (binding && binding.status !== "approved") continue;

    const svc = db.services.find((s) => s.id === rp.serviceId);
    const res = db.resources.find((r) => r.id === rp.resourceId);
    const act = db.actions.find((a) => a.id === rp.actionId);
    if (!svc || !res || !act) continue;

    if (!access[svc.name]) access[svc.name] = {};
    if (!access[svc.name][res.name]) access[svc.name][res.name] = [];
    if (!access[svc.name][res.name].includes(act.name)) {
      access[svc.name][res.name].push(act.name);
    }
  }

  return access;
}

export function paginateArray<T>(items: T[], page = 1, limit = 10): { items: T[]; pagination: PaginationMeta } {
  const safeLimit = Math.min(100, Math.max(1, limit));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const offset = (safePage - 1) * safeLimit;
  return {
    items: items.slice(offset, offset + safeLimit),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}
