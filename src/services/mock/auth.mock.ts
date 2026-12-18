import { ApiClientError, newId } from "@/contracts/common";
import type {
  ActionEntity,
  AuthPaginationInfo,
  AuthUser,
  ResourceEntity,
  RoleEntity,
  RolePermissionEntity,
  ServiceEntity,
  SessionData,
  UserRoleEntity,
} from "@/contracts/auth";
import { buildServicesAccessForUser, paginateArray, readMockDb, updateMockDb } from "./mock-db";

const delay = () => new Promise((r) => setTimeout(r, 80));

function sanitizeUser(u: AuthUser & { password?: string }): AuthUser {
  const { password: _pwd, ...rest } = u;
  return rest;
}

export const authMockService = {
  async signIn(email: string, password: string): Promise<SessionData> {
    await delay();
    return updateMockDb((db) => {
      const found = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!found || found.password !== password) {
        throw new ApiClientError(401, "Email atau password tidak sesuai");
      }
      if (found.banned) {
        throw new ApiClientError(403, `Akun sedang ditangguhkan: ${found.banReason || "Tanpa alasan"}`);
      }
      db.currentUserId = found.id;
      const servicesAccess = buildServicesAccessForUser(db, found.id);
      return {
        user: sanitizeUser(found),
        session: {
          id: newId(),
          token: `mock-token-${found.id}`,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          userId: found.id,
          servicesAccess,
          rawServicesAccess: JSON.stringify(servicesAccess),
        },
      };
    });
  },

  async switchPersona(userId: string): Promise<SessionData> {
    await delay();
    return updateMockDb((db) => {
      const found = db.users.find((u) => u.id === userId);
      if (!found) throw new ApiClientError(404, "User tidak ditemukan");
      db.currentUserId = found.id;
      const servicesAccess = buildServicesAccessForUser(db, found.id);
      return {
        user: sanitizeUser(found),
        session: {
          id: newId(),
          token: `mock-token-${found.id}`,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          userId: found.id,
          servicesAccess,
          rawServicesAccess: JSON.stringify(servicesAccess),
        },
      };
    });
  },

  async signOut(): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.currentUserId = null;
    });
  },

  async getSession(): Promise<SessionData | null> {
    await delay();
    const db = readMockDb();
    if (!db.currentUserId) return null;
    const found = db.users.find((u) => u.id === db.currentUserId);
    if (!found) return null;
    const servicesAccess = buildServicesAccessForUser(db, found.id);
    return {
      user: sanitizeUser(found),
      session: {
        id: `session-${found.id}`,
        token: `mock-token-${found.id}`,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        userId: found.id,
        servicesAccess,
        rawServicesAccess: JSON.stringify(servicesAccess),
      },
    };
  },

  async listDemoAccounts(): Promise<AuthUser[]> {
    const db = readMockDb();
    return db.users.map(sanitizeUser);
  },

  // --- Accounts ---
  async getUsers(page = 1, limit = 10, search?: string): Promise<{ users: AuthUser[]; pagination: AuthPaginationInfo }> {
    await delay();
    const db = readMockDb();
    const filtered = db.users
      .filter((u) => {
        if (!search) return true;
        const q = search.toLowerCase();
        return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      })
      .map(sanitizeUser);
    const paged = paginateArray(filtered, page, limit);
    return {
      users: paged.items,
      pagination: {
        totalUsers: paged.pagination.total,
        currentPage: paged.pagination.page,
        pageSize: paged.pagination.limit,
        totalPages: paged.pagination.totalPages,
      },
    };
  },

  async createUser(input: { name: string; email: string; password: string; role?: string }): Promise<AuthUser> {
    await delay();
    return updateMockDb((db) => {
      if (db.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
        throw new ApiClientError(409, "Email sudah terdaftar");
      }
      const now = new Date().toISOString();
      const user: AuthUser & { password: string } = {
        id: newId(),
        name: input.name,
        email: input.email,
        password: input.password,
        role: input.role || "user",
        banned: false,
        createdAt: now,
        updatedAt: now,
      };
      db.users.unshift(user);
      return sanitizeUser(user);
    });
  },

  async updateUser(userId: string, input: { name: string; email: string; role?: string }): Promise<AuthUser> {
    await delay();
    return updateMockDb((db) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) throw new ApiClientError(404, "User tidak ditemukan");
      user.name = input.name;
      user.email = input.email;
      if (input.role) user.role = input.role;
      user.updatedAt = new Date().toISOString();
      return sanitizeUser(user);
    });
  },

  async deleteUser(userId: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      if (db.currentUserId === userId) {
        throw new ApiClientError(400, "Tidak dapat menghapus akun yang sedang login");
      }
      db.users = db.users.filter((u) => u.id !== userId);
      db.userRoles = db.userRoles.filter((ur) => ur.userId !== userId);
    });
  },

  async banUser(userId: string, banReason: string, banExpiresIn?: number): Promise<AuthUser> {
    await delay();
    return updateMockDb((db) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) throw new ApiClientError(404, "User tidak ditemukan");
      user.banned = true;
      user.banReason = banReason;
      user.banExpires = banExpiresIn ? new Date(Date.now() + banExpiresIn * 1000).toISOString() : null;
      return sanitizeUser(user);
    });
  },

  async unbanUser(userId: string): Promise<AuthUser> {
    await delay();
    return updateMockDb((db) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) throw new ApiClientError(404, "User tidak ditemukan");
      user.banned = false;
      user.banReason = null;
      user.banExpires = null;
      return sanitizeUser(user);
    });
  },

  // --- User Roles ---
  async getUserRoles(userId?: string): Promise<UserRoleEntity[]> {
    await delay();
    const db = readMockDb();
    return db.userRoles
      .filter((ur) => (!userId ? true : ur.userId === userId))
      .map((ur) => {
        const u = db.users.find((x) => x.id === ur.userId);
        const r = db.roles.find((x) => x.id === ur.roleId);
        return {
          ...ur,
          userName: u?.name,
          userEmail: u?.email,
          roleName: r?.name,
        };
      });
  },

  async assignUserRole(userId: string, roleId: string): Promise<UserRoleEntity> {
    await delay();
    return updateMockDb((db) => {
      if (db.userRoles.some((ur) => ur.userId === userId && ur.roleId === roleId)) {
        throw new ApiClientError(409, "User sudah memiliki role tersebut");
      }
      const entity: UserRoleEntity = { userId, roleId, createdAt: new Date().toISOString() };
      db.userRoles.push(entity);
      return entity;
    });
  },

  async removeUserRole(userId: string, roleId: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.userRoles = db.userRoles.filter((ur) => !(ur.userId === userId && ur.roleId === roleId));
    });
  },

  // --- Roles ---
  async getRoles(): Promise<RoleEntity[]> {
    await delay();
    return [...readMockDb().roles];
  },

  async createRole(input: { name: string; description?: string }): Promise<RoleEntity> {
    await delay();
    return updateMockDb((db) => {
      if (db.roles.some((r) => r.name.toLowerCase() === input.name.toLowerCase())) {
        throw new ApiClientError(409, "Nama role sudah ada");
      }
      const role: RoleEntity = {
        id: newId(),
        name: input.name,
        description: input.description || null,
        createdAt: new Date().toISOString(),
      };
      db.roles.push(role);
      return role;
    });
  },

  async updateRole(id: string, input: { name: string; description?: string }): Promise<RoleEntity> {
    await delay();
    return updateMockDb((db) => {
      const role = db.roles.find((r) => r.id === id);
      if (!role) throw new ApiClientError(404, "Role tidak ditemukan");
      role.name = input.name;
      role.description = input.description || null;
      return role;
    });
  },

  async deleteRole(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.roles = db.roles.filter((r) => r.id !== id);
      db.userRoles = db.userRoles.filter((ur) => ur.roleId !== id);
      db.rolePermissions = db.rolePermissions.filter((rp) => rp.roleId !== id);
    });
  },

  // --- Services, Resources, Actions ---
  async getServices(): Promise<ServiceEntity[]> {
    await delay();
    return [...readMockDb().services];
  },

  async createService(input: { name: string; description?: string }): Promise<ServiceEntity> {
    await delay();
    return updateMockDb((db) => {
      if (db.services.some((s) => s.name === input.name)) {
        throw new ApiClientError(409, "Nama service sudah terdaftar");
      }
      const svc: ServiceEntity = {
        id: newId(),
        name: input.name,
        description: input.description || null,
        createdAt: new Date().toISOString(),
      };
      db.services.push(svc);
      return svc;
    });
  },

  async deleteService(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.services = db.services.filter((s) => s.id !== id);
      db.resources = db.resources.filter((r) => r.serviceId !== id);
      db.rolePermissions = db.rolePermissions.filter((rp) => rp.serviceId !== id);
    });
  },

  async getResources(serviceId?: string): Promise<ResourceEntity[]> {
    await delay();
    const db = readMockDb();
    return db.resources
      .filter((r) => (!serviceId ? true : r.serviceId === serviceId))
      .map((r) => ({
        ...r,
        service: db.services.find((s) => s.id === r.serviceId)
          ? { id: r.serviceId, name: db.services.find((s) => s.id === r.serviceId)!.name }
          : undefined,
      }));
  },

  async createResource(input: { serviceId: string; name: string; description?: string }): Promise<ResourceEntity> {
    await delay();
    return updateMockDb((db) => {
      if (db.resources.some((r) => r.serviceId === input.serviceId && r.name === input.name)) {
        throw new ApiClientError(409, "Resource sudah ada pada service ini");
      }
      const res: ResourceEntity = {
        id: newId(),
        serviceId: input.serviceId,
        name: input.name,
        description: input.description || null,
        createdAt: new Date().toISOString(),
      };
      db.resources.push(res);
      return res;
    });
  },

  async deleteResource(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.resources = db.resources.filter((r) => r.id !== id);
      db.rolePermissions = db.rolePermissions.filter((rp) => rp.resourceId !== id);
    });
  },

  async getActions(): Promise<ActionEntity[]> {
    await delay();
    return [...readMockDb().actions];
  },

  async createAction(input: { name: string; description?: string }): Promise<ActionEntity> {
    await delay();
    return updateMockDb((db) => {
      if (db.actions.some((a) => a.name === input.name)) {
        throw new ApiClientError(409, "Action sudah ada");
      }
      const act: ActionEntity = {
        id: newId(),
        name: input.name,
        description: input.description || null,
        createdAt: new Date().toISOString(),
      };
      db.actions.push(act);
      return act;
    });
  },

  // --- Role Permissions ---
  async getRolePermissions(roleId?: string): Promise<RolePermissionEntity[]> {
    await delay();
    const db = readMockDb();
    return db.rolePermissions
      .filter((rp) => (!roleId ? true : rp.roleId === roleId))
      .map((rp) => ({
        ...rp,
        roleName: db.roles.find((r) => r.id === rp.roleId)?.name,
        serviceName: db.services.find((s) => s.id === rp.serviceId)?.name,
        resourceName: db.resources.find((r) => r.id === rp.resourceId)?.name,
        actionName: db.actions.find((a) => a.id === rp.actionId)?.name,
      }));
  },

  async toggleRolePermission(input: {
    roleId: string;
    serviceId: string;
    resourceId: string;
    actionId: string;
  }): Promise<{ enabled: boolean }> {
    await delay();
    return updateMockDb((db) => {
      const idx = db.rolePermissions.findIndex(
        (rp) =>
          rp.roleId === input.roleId &&
          rp.serviceId === input.serviceId &&
          rp.resourceId === input.resourceId &&
          rp.actionId === input.actionId,
      );
      if (idx >= 0) {
        db.rolePermissions.splice(idx, 1);
        return { enabled: false };
      }
      db.rolePermissions.push({
        id: newId(),
        ...input,
        createdAt: new Date().toISOString(),
      });
      return { enabled: true };
    });
  },
};
