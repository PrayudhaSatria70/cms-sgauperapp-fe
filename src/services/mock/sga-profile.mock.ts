import { ApiClientError, newId, type PaginationMeta } from "@/contracts/common";
import type { SgaDivision, SgaEvent, SgaEventStatus, SgaMember, SgaMission, SgaRole } from "@/contracts/sga-profile";
import { paginateArray, readMockDb, updateMockDb } from "./mock-db";

const delay = () => new Promise((r) => setTimeout(r, 70));

export const sgaProfileMockService = {
  // --- Missions ---
  async getMissions(params?: { page?: number; limit?: number; search?: string }): Promise<{
    missions: SgaMission[];
    pagination: PaginationMeta;
  }> {
    await delay();
    const db = readMockDb();
    const list = db.sgaMissions
      .filter((m) => {
        if (!params?.search) return true;
        const q = params.search.toLowerCase();
        return m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
      })
      .sort((a, b) => a.display_order - b.display_order);
    const paged = paginateArray(list, params?.page, params?.limit);
    return { missions: paged.items, pagination: paged.pagination };
  },

  async createMission(input: { title: string; description: string; display_order: number }): Promise<SgaMission> {
    await delay();
    return updateMockDb((db) => {
      const now = new Date().toISOString();
      const item: SgaMission = { id: newId(), ...input, created_at: now, updated_at: now };
      db.sgaMissions.push(item);
      return item;
    });
  },

  async updateMission(id: string, input: { title: string; description: string; display_order: number }): Promise<SgaMission> {
    await delay();
    return updateMockDb((db) => {
      const item = db.sgaMissions.find((m) => m.id === id);
      if (!item) throw new ApiClientError(404, "Mission tidak ditemukan");
      Object.assign(item, input, { updated_at: new Date().toISOString() });
      return item;
    });
  },

  async deleteMission(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.sgaMissions = db.sgaMissions.filter((m) => m.id !== id);
    });
  },

  // --- Divisions ---
  async getDivisions(params?: { page?: number; limit?: number; search?: string }): Promise<{
    divisions: Array<SgaDivision & { memberCount: number }>;
    pagination: PaginationMeta;
  }> {
    await delay();
    const db = readMockDb();
    const list = db.sgaDivisions
      .filter((d) => (!params?.search ? true : d.name.toLowerCase().includes(params.search.toLowerCase())))
      .map((d) => ({
        ...d,
        memberCount: db.sgaMembers.filter((m) => m.division_id === d.id).length,
      }));
    const paged = paginateArray(list, params?.page, params?.limit ?? 50);
    return { divisions: paged.items, pagination: paged.pagination };
  },

  async createDivision(input: { name: string }): Promise<SgaDivision> {
    await delay();
    return updateMockDb((db) => {
      if (db.sgaDivisions.some((d) => d.name.toLowerCase() === input.name.toLowerCase())) {
        throw new ApiClientError(409, "Nama divisi sudah digunakan");
      }
      const now = new Date().toISOString();
      const item: SgaDivision = { id: newId(), name: input.name, created_at: now, updated_at: now };
      db.sgaDivisions.push(item);
      return item;
    });
  },

  async updateDivision(id: string, input: { name: string }): Promise<SgaDivision> {
    await delay();
    return updateMockDb((db) => {
      const item = db.sgaDivisions.find((d) => d.id === id);
      if (!item) throw new ApiClientError(404, "Division tidak ditemukan");
      item.name = input.name;
      item.updated_at = new Date().toISOString();
      return item;
    });
  },

  async deleteDivision(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      if (db.sgaMembers.some((m) => m.division_id === id)) {
        throw new ApiClientError(400, "Divisi masih memiliki anggota aktif");
      }
      db.sgaDivisions = db.sgaDivisions.filter((d) => d.id !== id);
    });
  },

  // --- Roles ---
  async getRoles(params?: { page?: number; limit?: number }): Promise<{
    roles: Array<SgaRole & { memberCount: number }>;
    pagination: PaginationMeta;
  }> {
    await delay();
    const db = readMockDb();
    const list = [...db.sgaRoles]
      .sort((a, b) => a.hierarchy_level - b.hierarchy_level)
      .map((r) => ({
        ...r,
        memberCount: db.sgaMembers.filter((m) => m.role_id === r.id).length,
      }));
    const paged = paginateArray(list, params?.page, params?.limit ?? 50);
    return { roles: paged.items, pagination: paged.pagination };
  },

  async createRole(input: { name: string; hierarchy_level: number }): Promise<SgaRole> {
    await delay();
    return updateMockDb((db) => {
      if (db.sgaRoles.some((r) => r.name.toLowerCase() === input.name.toLowerCase())) {
        throw new ApiClientError(409, "Nama jabatan sudah digunakan");
      }
      const now = new Date().toISOString();
      const item: SgaRole = { id: newId(), ...input, created_at: now, updated_at: now };
      db.sgaRoles.push(item);
      return item;
    });
  },

  async updateRole(id: string, input: { name: string; hierarchy_level: number }): Promise<SgaRole> {
    await delay();
    return updateMockDb((db) => {
      const item = db.sgaRoles.find((r) => r.id === id);
      if (!item) throw new ApiClientError(404, "Role tidak ditemukan");
      Object.assign(item, input, { updated_at: new Date().toISOString() });
      return item;
    });
  },

  async deleteRole(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      if (db.sgaMembers.some((m) => m.role_id === id)) {
        throw new ApiClientError(400, "Jabatan masih digunakan oleh anggota");
      }
      db.sgaRoles = db.sgaRoles.filter((r) => r.id !== id);
    });
  },

  // --- Members ---
  async getMembers(params?: {
    page?: number;
    limit?: number;
    search?: string;
    division_id?: string;
    role_id?: string;
  }): Promise<{ members: SgaMember[]; pagination: PaginationMeta }> {
    await delay();
    const db = readMockDb();
    const enriched = db.sgaMembers
      .filter((m) => {
        if (params?.division_id && m.division_id !== params.division_id) return false;
        if (params?.role_id && m.role_id !== params.role_id) return false;
        if (params?.search && !m.fullname.toLowerCase().includes(params.search.toLowerCase())) return false;
        return true;
      })
      .map((m) => ({
        ...m,
        division: db.sgaDivisions.find((d) => d.id === m.division_id),
        role: db.sgaRoles.find((r) => r.id === m.role_id),
      }))
      .sort((a, b) => (a.role?.hierarchy_level ?? 99) - (b.role?.hierarchy_level ?? 99));
    const paged = paginateArray(enriched, params?.page, params?.limit ?? 10);
    return { members: paged.items, pagination: paged.pagination };
  },

  async createMember(input: {
    fullname: string;
    division_id: string;
    role_id: string;
    linkedin_url?: string;
    image_path?: string;
  }): Promise<SgaMember> {
    await delay();
    return updateMockDb((db) => {
      const now = new Date().toISOString();
      const item: SgaMember = {
        id: newId(),
        fullname: input.fullname,
        division_id: input.division_id,
        role_id: input.role_id,
        linkedin_url: input.linkedin_url || null,
        image_path: input.image_path || null,
        created_at: now,
        updated_at: now,
      };
      db.sgaMembers.unshift(item);
      return item;
    });
  },

  async updateMember(
    id: string,
    input: {
      fullname: string;
      division_id: string;
      role_id: string;
      linkedin_url?: string;
      image_path?: string | null;
    },
  ): Promise<SgaMember> {
    await delay();
    return updateMockDb((db) => {
      const item = db.sgaMembers.find((m) => m.id === id);
      if (!item) throw new ApiClientError(404, "Member tidak ditemukan");
      item.fullname = input.fullname;
      item.division_id = input.division_id;
      item.role_id = input.role_id;
      item.linkedin_url = input.linkedin_url || null;
      if (input.image_path !== undefined) item.image_path = input.image_path;
      item.updated_at = new Date().toISOString();
      return item;
    });
  },

  async deleteMember(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.sgaMembers = db.sgaMembers.filter((m) => m.id !== id);
    });
  },

  // --- Events ---
  async getEvents(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: SgaEventStatus;
  }): Promise<{ events: SgaEvent[]; pagination: PaginationMeta }> {
    await delay();
    const db = readMockDb();
    const list = db.sgaEvents
      .filter((e) => {
        if (params?.status && e.status !== params.status) return false;
        if (params?.search) {
          const q = params.search.toLowerCase();
          return e.name.toLowerCase().includes(q) || e.location.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());
    const paged = paginateArray(list, params?.page, params?.limit ?? 10);
    return { events: paged.items, pagination: paged.pagination };
  },

  async createEvent(input: {
    name: string;
    description: string;
    start_date: string;
    end_date: string;
    location: string;
    status: SgaEventStatus;
    registration_link?: string;
    logo_path?: string;
  }): Promise<SgaEvent> {
    await delay();
    return updateMockDb((db) => {
      const now = new Date().toISOString();
      const item: SgaEvent = {
        id: newId(),
        name: input.name,
        description: input.description,
        start_date: new Date(input.start_date).toISOString(),
        end_date: new Date(input.end_date).toISOString(),
        location: input.location,
        status: input.status,
        registration_link: input.registration_link || null,
        logo_path: input.logo_path || null,
        created_at: now,
        updated_at: now,
      };
      db.sgaEvents.unshift(item);
      return item;
    });
  },

  async updateEvent(
    id: string,
    input: {
      name: string;
      description: string;
      start_date: string;
      end_date: string;
      location: string;
      status: SgaEventStatus;
      registration_link?: string;
      logo_path?: string | null;
    },
  ): Promise<SgaEvent> {
    await delay();
    return updateMockDb((db) => {
      const item = db.sgaEvents.find((e) => e.id === id);
      if (!item) throw new ApiClientError(404, "Event tidak ditemukan");
      item.name = input.name;
      item.description = input.description;
      item.start_date = new Date(input.start_date).toISOString();
      item.end_date = new Date(input.end_date).toISOString();
      item.location = input.location;
      item.status = input.status;
      item.registration_link = input.registration_link || null;
      if (input.logo_path !== undefined) item.logo_path = input.logo_path;
      item.updated_at = new Date().toISOString();
      return item;
    });
  },

  async deleteEvent(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.sgaEvents = db.sgaEvents.filter((e) => e.id !== id);
    });
  },
};
