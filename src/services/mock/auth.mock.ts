import { ApiClientError, newId } from "@/contracts/common";
import type {
  AccessBindingEntity,
  AccessStatus,
  ActionEntity,
  ActiveSessionEntity,
  AuthPaginationInfo,
  AuthUser,
  ResourceEntity,
  RoleEntity,
  RolePermissionEntity,
  ServiceEntity,
  SessionData,
  SgaAccountDivision,
  SystemRole,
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
      if (!db.sessions) db.sessions = [];
      const token = `mock-token-${found.id}`;
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const existingSession = db.sessions.find((s) => s.token === token);
      if (existingSession) {
        existingSession.expiresAt = expiresAt;
      } else {
        db.sessions.unshift({
          id: newId(),
          token,
          userId: found.id,
          ipAddress: "127.0.0.1",
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Local Browser",
          city: "Jakarta",
          country: "ID",
          timezone: "Asia/Jakarta",
          createdAt: new Date().toISOString(),
          expiresAt,
        });
      }
      const servicesAccess = buildServicesAccessForUser(db, found.id);
      return {
        user: sanitizeUser(found),
        session: {
          id: existingSession?.id ?? newId(),
          token,
          expiresAt,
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
      if (!db.sessions) db.sessions = [];
      const token = `mock-token-${found.id}`;
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const existingSession = db.sessions.find((s) => s.token === token);
      if (existingSession) {
        existingSession.expiresAt = expiresAt;
      } else {
        db.sessions.unshift({
          id: newId(),
          token,
          userId: found.id,
          ipAddress: "127.0.0.1",
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Local Browser",
          city: "Jakarta",
          country: "ID",
          timezone: "Asia/Jakarta",
          createdAt: new Date().toISOString(),
          expiresAt,
        });
      }
      const servicesAccess = buildServicesAccessForUser(db, found.id);
      return {
        user: sanitizeUser(found),
        session: {
          id: existingSession?.id ?? newId(),
          token,
          expiresAt,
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
  async getUsers(
    page = 1,
    limit = 10,
    search?: string,
    filters?: { division?: string; role?: string },
  ): Promise<{ users: AuthUser[]; pagination: AuthPaginationInfo }> {
    await delay();
    const db = readMockDb();
    const filtered = db.users
      .filter((u) => {
        if (filters?.division && u.division !== filters.division) return false;
        if (filters?.role && u.role !== filters.role) return false;
        if (!search) return true;
        const q = search.toLowerCase();
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q) ||
          u.division.toLowerCase().includes(q)
        );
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

  async createUser(input: {
    name: string;
    email: string;
    password: string;
    role: SystemRole;
    division: SgaAccountDivision;
  }): Promise<AuthUser> {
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
        role: input.role,
        division: input.division,
        banned: false,
        createdAt: now,
        updatedAt: now,
      };
      db.users.unshift(user);
      const matchedRole = db.roles.find((r) => r.systemRole === input.role);
      if (matchedRole) {
        db.userRoles.push({ userId: user.id, roleId: matchedRole.id, createdAt: now });
      }
      return sanitizeUser(user);
    });
  },

  async updateUser(
    userId: string,
    input: {
      name: string;
      email: string;
      role: SystemRole;
      division: SgaAccountDivision;
    },
  ): Promise<AuthUser> {
    await delay();
    return updateMockDb((db) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) throw new ApiClientError(404, "User tidak ditemukan");
      if (db.currentUserId === userId && input.role !== "admin") {
        throw new ApiClientError(400, "Tidak dapat menurunkan system role akun yang sedang login");
      }
      const prevRole = user.role;
      user.name = input.name;
      user.email = input.email;
      user.role = input.role;
      user.division = input.division;
      user.updatedAt = new Date().toISOString();
      if (prevRole !== input.role) {
        const matchedRole = db.roles.find((r) => r.systemRole === input.role);
        if (matchedRole) {
          db.userRoles = db.userRoles.filter((ur) => ur.userId !== userId);
          db.userRoles.push({ userId, roleId: matchedRole.id, createdAt: new Date().toISOString() });
        }
      }
      return sanitizeUser(user);
    });
  },

  async updateUserSystemRole(userId: string, role: SystemRole): Promise<AuthUser> {
    await delay();
    return updateMockDb((db) => {
      const user = db.users.find((u) => u.id === userId);
      if (!user) throw new ApiClientError(404, "User tidak ditemukan");
      if (db.currentUserId === userId && role !== "admin") {
        throw new ApiClientError(400, "Tidak dapat menurunkan system role akun yang sedang login");
      }
      user.role = role;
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
    const db = readMockDb();
    return db.roles.map((r) => {
      const assignedIds = db.userRoles.filter((ur) => ur.roleId === r.id).map((ur) => ur.userId);
      const assignedAccounts = db.users
        .filter((u) => assignedIds.includes(u.id))
        .map((u) => ({ id: u.id, name: u.name, email: u.email }));
      return {
        ...r,
        assignedAccounts,
      };
    });
  },

  async createRole(input: {
    name: string;
    systemRole?: SystemRole;
    description?: string;
    status?: AccessStatus;
  }): Promise<RoleEntity> {
    await delay();
    return updateMockDb((db) => {
      if (db.roles.some((r) => r.name.toLowerCase() === input.name.toLowerCase())) {
        throw new ApiClientError(409, "Nama role sudah ada");
      }
      const role: RoleEntity = {
        id: newId(),
        name: input.name,
        systemRole: input.systemRole || "user",
        description: input.description || null,
        status: input.status || "approved",
        createdAt: new Date().toISOString(),
      };
      db.roles.push(role);
      return role;
    });
  },

  async updateRole(
    id: string,
    input: { name: string; systemRole?: SystemRole; description?: string; status?: AccessStatus },
  ): Promise<RoleEntity> {
    await delay();
    return updateMockDb((db) => {
      const role = db.roles.find((r) => r.id === id);
      if (!role) throw new ApiClientError(404, "Role tidak ditemukan");
      if (input.systemRole && input.systemRole !== role.systemRole) {
        const currentAssigned = db.userRoles.some(
          (ur) => ur.roleId === id && ur.userId === db.currentUserId,
        );
        if (currentAssigned && input.systemRole !== "admin") {
          throw new ApiClientError(400, "Tidak dapat menurunkan system role akun yang sedang login");
        }
        role.systemRole = input.systemRole;
        for (const ur of db.userRoles) {
          if (ur.roleId === id) {
            const u = db.users.find((usr) => usr.id === ur.userId);
            if (u) u.role = input.systemRole;
          }
        }
      }
      role.name = input.name;
      role.description = input.description || null;
      if (input.status) role.status = input.status;
      return role;
    });
  },

  async updateRoleSystemRole(id: string, systemRole: SystemRole): Promise<RoleEntity> {
    await delay();
    return updateMockDb((db) => {
      const role = db.roles.find((r) => r.id === id);
      if (!role) throw new ApiClientError(404, "Role tidak ditemukan");
      const currentAssigned = db.userRoles.some(
        (ur) => ur.roleId === id && ur.userId === db.currentUserId,
      );
      if (currentAssigned && systemRole !== "admin") {
        throw new ApiClientError(400, "Tidak dapat menurunkan system role akun yang sedang login");
      }
      role.systemRole = systemRole;
      for (const ur of db.userRoles) {
        if (ur.roleId === id) {
          const u = db.users.find((usr) => usr.id === ur.userId);
          if (u) u.role = systemRole;
        }
      }
      return role;
    });
  },

  async updateRoleStatus(id: string, status: AccessStatus): Promise<RoleEntity> {
    await delay();
    return updateMockDb((db) => {
      const role = db.roles.find((r) => r.id === id);
      if (!role) throw new ApiClientError(404, "Role tidak ditemukan");
      role.status = status;
      return role;
    });
  },

  async deleteRole(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.roles = db.roles.filter((r) => r.id !== id);
      db.userRoles = db.userRoles.filter((ur) => ur.roleId !== id);
      db.rolePermissions = db.rolePermissions.filter((rp) => rp.roleId !== id);
      db.accessBindings = db.accessBindings.filter((ab) => ab.roleId !== id);
    });
  },

  // --- Access Bindings (Role <-> Service: approved | pending | rejected | revoked) ---
  async getAccessBindings(roleId?: string): Promise<AccessBindingEntity[]> {
    await delay();
    const db = readMockDb();
    return db.accessBindings
      .filter((b) => (!roleId ? true : b.roleId === roleId))
      .map((b) => ({
        ...b,
        roleName: db.roles.find((r) => r.id === b.roleId)?.name,
        serviceName: db.services.find((s) => s.id === b.serviceId)?.name,
      }));
  },

  async setAccessBindingStatus(input: {
    roleId: string;
    serviceId: string;
    status: AccessStatus;
    note?: string;
  }): Promise<AccessBindingEntity> {
    await delay();
    return updateMockDb((db) => {
      const reviewer = db.users.find((u) => u.id === db.currentUserId)?.name || "Admin";
      const now = new Date().toISOString();
      let binding = db.accessBindings.find(
        (b) => b.roleId === input.roleId && b.serviceId === input.serviceId,
      );
      if (!binding) {
        binding = {
          id: newId(),
          roleId: input.roleId,
          serviceId: input.serviceId,
          status: input.status,
          note: input.note || null,
          updatedBy: reviewer,
          updatedAt: now,
        };
        db.accessBindings.unshift(binding);
      } else {
        binding.status = input.status;
        if (input.note !== undefined) binding.note = input.note || null;
        binding.updatedBy = reviewer;
        binding.updatedAt = now;
      }

      const roleName = db.roles.find((r) => r.id === input.roleId)?.name || "Role";
      const serviceName = db.services.find((s) => s.id === input.serviceId)?.name || "Service";

      return { ...binding, roleName, serviceName };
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

  // --- Sessions (selaras dengan GET/POST revoke-session di apps/auth) ---
  async getSessions(search?: string, roleFilter?: string): Promise<ActiveSessionEntity[]> {
    await delay();
    const db = readMockDb();
    const currentToken = db.currentUserId ? `mock-token-${db.currentUserId}` : null;
    const rows = (db.sessions ?? [])
      .map((s) => {
        const u = db.users.find((usr) => usr.id === s.userId);
        return {
          ...s,
          userName: u?.name ?? "Unknown User",
          userEmail: u?.email ?? "—",
          userRole: u?.role,
          isCurrent: s.token === currentToken,
        };
      })
      .filter((s) => {
        if (roleFilter && s.userRole !== roleFilter) return false;
        if (!search) return true;
        const q = search.toLowerCase();
        return (
          (s.userName || "").toLowerCase().includes(q) ||
          (s.userEmail || "").toLowerCase().includes(q) ||
          (s.ipAddress || "").toLowerCase().includes(q) ||
          (s.userAgent || "").toLowerCase().includes(q) ||
          (s.city || "").toLowerCase().includes(q) ||
          (s.country || "").toLowerCase().includes(q) ||
          s.token.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return rows;
  },

  async revokeSession(token: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      const currentToken = db.currentUserId ? `mock-token-${db.currentUserId}` : null;
      if (token === currentToken) {
        throw new ApiClientError(400, "Tidak dapat mencabut sesi yang sedang aktif digunakan");
      }
      db.sessions = (db.sessions ?? []).filter((s) => s.token !== token);
    });
  },

  async revokeAllUserSessions(userId: string): Promise<number> {
    await delay();
    return updateMockDb((db) => {
      const currentToken = db.currentUserId ? `mock-token-${db.currentUserId}` : null;
      const before = (db.sessions ?? []).length;
      db.sessions = (db.sessions ?? []).filter((s) => {
        if (s.userId !== userId) return true;
        if (s.token === currentToken) return true;
        return false;
      });
      return before - db.sessions.length;
    });
  },
};
