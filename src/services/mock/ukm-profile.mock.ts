import { ApiClientError, newId, type PaginationMeta } from "@/contracts/common";
import type {
  UkmActivity,
  UkmCategory,
  UkmManagement,
  UkmMission,
  UkmProfile,
  UkmProgram,
  UkmProgramPeriod,
} from "@/contracts/ukm-profile";
import { paginateArray, readMockDb, updateMockDb } from "./mock-db";

const delay = () => new Promise((r) => setTimeout(r, 70));

export const ukmProfileMockService = {
  // --- Categories ---
  async getCategories(): Promise<Array<UkmCategory & { profileCount: number }>> {
    await delay();
    const db = readMockDb();
    return db.ukmCategories.map((c) => ({
      ...c,
      profileCount: db.ukmProfiles.filter((p) => p.organizationCategoryId === c.id).length,
    }));
  },

  async createCategory(input: { name: string }): Promise<UkmCategory> {
    await delay();
    return updateMockDb((db) => {
      if (db.ukmCategories.some((c) => c.name.toLowerCase() === input.name.toLowerCase())) {
        throw new ApiClientError(409, "Nama kategori UKM sudah ada");
      }
      const now = new Date().toISOString();
      const item: UkmCategory = { id: newId(), name: input.name, createdAt: now, updatedAt: now };
      db.ukmCategories.push(item);
      return item;
    });
  },

  async updateCategory(id: string, input: { name: string }): Promise<UkmCategory> {
    await delay();
    return updateMockDb((db) => {
      const item = db.ukmCategories.find((c) => c.id === id);
      if (!item) throw new ApiClientError(404, "Kategori tidak ditemukan");
      item.name = input.name;
      item.updatedAt = new Date().toISOString();
      return item;
    });
  },

  async deleteCategory(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      if (db.ukmProfiles.some((p) => p.organizationCategoryId === id)) {
        throw new ApiClientError(400, "Kategori masih digunakan oleh profil UKM");
      }
      db.ukmCategories = db.ukmCategories.filter((c) => c.id !== id);
    });
  },

  // --- Profiles ---
  async getProfiles(params?: {
    page?: number;
    limit?: number;
    search?: string;
    organization_category_id?: string;
  }): Promise<{ profiles: UkmProfile[]; pagination: PaginationMeta }> {
    await delay();
    const db = readMockDb();
    const list = db.ukmProfiles
      .filter((p) => {
        if (params?.organization_category_id && p.organizationCategoryId !== params.organization_category_id) {
          return false;
        }
        if (params?.search) {
          const q = params.search.toLowerCase();
          return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
        }
        return true;
      })
      .map((p) => ({
        ...p,
        organizationCategory: db.ukmCategories.find((c) => c.id === p.organizationCategoryId),
      }));
    const paged = paginateArray(list, params?.page, params?.limit ?? 10);
    return { profiles: paged.items, pagination: paged.pagination };
  },

  async getProfileById(id: string): Promise<UkmProfile> {
    await delay();
    const db = readMockDb();
    const found = db.ukmProfiles.find((p) => p.id === id);
    if (!found) throw new ApiClientError(404, "Profil UKM tidak ditemukan");
    return {
      ...found,
      organizationCategory: db.ukmCategories.find((c) => c.id === found.organizationCategoryId),
    };
  },

  async createProfile(input: {
    name: string;
    description: string;
    vision: string;
    membersCount: number;
    organizationCategoryId: string;
    coverImageUrl?: string;
    logoUrl?: string;
    instagramUrl?: string;
    whatsappUrl?: string;
    registrationLink?: string;
  }): Promise<UkmProfile> {
    await delay();
    return updateMockDb((db) => {
      const now = new Date().toISOString();
      const item: UkmProfile = {
        id: newId(),
        name: input.name,
        description: input.description,
        vision: input.vision,
        membersCount: input.membersCount,
        organizationCategoryId: input.organizationCategoryId,
        coverImageUrl: input.coverImageUrl || null,
        logoUrl: input.logoUrl || null,
        instagramUrl: input.instagramUrl || null,
        whatsappUrl: input.whatsappUrl || null,
        registrationLink: input.registrationLink || null,
        createdAt: now,
        updatedAt: now,
      };
      db.ukmProfiles.unshift(item);
      return item;
    });
  },

  async updateProfile(
    id: string,
    input: {
      name: string;
      description: string;
      vision: string;
      membersCount: number;
      organizationCategoryId: string;
      coverImageUrl?: string | null;
      logoUrl?: string | null;
      instagramUrl?: string;
      whatsappUrl?: string;
      registrationLink?: string;
    },
  ): Promise<UkmProfile> {
    await delay();
    return updateMockDb((db) => {
      const item = db.ukmProfiles.find((p) => p.id === id);
      if (!item) throw new ApiClientError(404, "Profil UKM tidak ditemukan");
      item.name = input.name;
      item.description = input.description;
      item.vision = input.vision;
      item.membersCount = input.membersCount;
      item.organizationCategoryId = input.organizationCategoryId;
      if (input.coverImageUrl !== undefined) item.coverImageUrl = input.coverImageUrl;
      if (input.logoUrl !== undefined) item.logoUrl = input.logoUrl;
      item.instagramUrl = input.instagramUrl || null;
      item.whatsappUrl = input.whatsappUrl || null;
      item.registrationLink = input.registrationLink || null;
      item.updatedAt = new Date().toISOString();
      return item;
    });
  },

  async deleteProfile(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.ukmProfiles = db.ukmProfiles.filter((p) => p.id !== id);
      db.ukmMissions = db.ukmMissions.filter((m) => m.organizationProfileId !== id);
      db.ukmPrograms = db.ukmPrograms.filter((p) => p.organizationProfileId !== id);
      db.ukmManagements = db.ukmManagements.filter((m) => m.organizationProfileId !== id);
      db.ukmActivities = db.ukmActivities.filter((a) => a.organizationProfileId !== id);
    });
  },

  // --- Child Resources by Profile ---
  async getMissionsByProfile(profileId: string): Promise<UkmMission[]> {
    await delay();
    return readMockDb()
      .ukmMissions.filter((m) => m.organizationProfileId === profileId)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  },

  async createMission(input: { content: string; displayOrder: number; organizationProfileId: string }): Promise<UkmMission> {
    await delay();
    return updateMockDb((db) => {
      if (
        db.ukmMissions.some(
          (m) => m.organizationProfileId === input.organizationProfileId && m.displayOrder === input.displayOrder,
        )
      ) {
        throw new ApiClientError(409, "Urutan tampil (displayOrder) misi sudah ada untuk UKM ini");
      }
      const now = new Date().toISOString();
      const item: UkmMission = { id: newId(), ...input, createdAt: now, updatedAt: now };
      db.ukmMissions.push(item);
      return item;
    });
  },

  async updateMission(id: string, input: { content: string; displayOrder: number }): Promise<UkmMission> {
    await delay();
    return updateMockDb((db) => {
      const item = db.ukmMissions.find((m) => m.id === id);
      if (!item) throw new ApiClientError(404, "Misi UKM tidak ditemukan");
      Object.assign(item, input, { updatedAt: new Date().toISOString() });
      return item;
    });
  },

  async deleteMission(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.ukmMissions = db.ukmMissions.filter((m) => m.id !== id);
    });
  },

  async getProgramsByProfile(profileId: string): Promise<UkmProgram[]> {
    await delay();
    return readMockDb().ukmPrograms.filter((p) => p.organizationProfileId === profileId);
  },

  async createProgram(input: {
    title: string;
    name: string;
    description: string;
    period: UkmProgramPeriod;
    note?: string;
    organizationProfileId: string;
  }): Promise<UkmProgram> {
    await delay();
    return updateMockDb((db) => {
      const now = new Date().toISOString();
      const item: UkmProgram = {
        id: newId(),
        ...input,
        note: input.note || null,
        createdAt: now,
        updatedAt: now,
      };
      db.ukmPrograms.unshift(item);
      return item;
    });
  },

  async updateProgram(
    id: string,
    input: { title: string; name: string; description: string; period: UkmProgramPeriod; note?: string },
  ): Promise<UkmProgram> {
    await delay();
    return updateMockDb((db) => {
      const item = db.ukmPrograms.find((p) => p.id === id);
      if (!item) throw new ApiClientError(404, "Program kerja tidak ditemukan");
      Object.assign(item, { ...input, note: input.note || null, updatedAt: new Date().toISOString() });
      return item;
    });
  },

  async deleteProgram(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.ukmPrograms = db.ukmPrograms.filter((p) => p.id !== id);
    });
  },

  async getManagementsByProfile(profileId: string): Promise<UkmManagement[]> {
    await delay();
    return readMockDb().ukmManagements.filter((m) => m.organizationProfileId === profileId);
  },

  async createManagement(input: {
    name: string;
    division: string;
    position: string;
    organizationProfileId: string;
  }): Promise<UkmManagement> {
    await delay();
    return updateMockDb((db) => {
      const now = new Date().toISOString();
      const item: UkmManagement = { id: newId(), ...input, createdAt: now, updatedAt: now };
      db.ukmManagements.push(item);
      return item;
    });
  },

  async updateManagement(id: string, input: { name: string; division: string; position: string }): Promise<UkmManagement> {
    await delay();
    return updateMockDb((db) => {
      const item = db.ukmManagements.find((m) => m.id === id);
      if (!item) throw new ApiClientError(404, "Pengurus tidak ditemukan");
      Object.assign(item, input, { updatedAt: new Date().toISOString() });
      return item;
    });
  },

  async deleteManagement(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.ukmManagements = db.ukmManagements.filter((m) => m.id !== id);
    });
  },

  async getActivitiesByProfile(profileId: string): Promise<UkmActivity[]> {
    await delay();
    return readMockDb()
      .ukmActivities.filter((a) => a.organizationProfileId === profileId)
      .sort((a, b) => new Date(b.activityDate).getTime() - new Date(a.activityDate).getTime());
  },

  async createActivity(input: {
    title: string;
    description: string;
    activityDate: string;
    activityPhotoUrl: string;
    organizationProfileId: string;
  }): Promise<UkmActivity> {
    await delay();
    return updateMockDb((db) => {
      const now = new Date().toISOString();
      const item: UkmActivity = { id: newId(), ...input, createdAt: now, updatedAt: now };
      db.ukmActivities.unshift(item);
      return item;
    });
  },

  async updateActivity(
    id: string,
    input: { title: string; description: string; activityDate: string; activityPhotoUrl: string },
  ): Promise<UkmActivity> {
    await delay();
    return updateMockDb((db) => {
      const item = db.ukmActivities.find((a) => a.id === id);
      if (!item) throw new ApiClientError(404, "Aktivitas tidak ditemukan");
      Object.assign(item, input, { updatedAt: new Date().toISOString() });
      return item;
    });
  },

  async deleteActivity(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.ukmActivities = db.ukmActivities.filter((a) => a.id !== id);
    });
  },
};
