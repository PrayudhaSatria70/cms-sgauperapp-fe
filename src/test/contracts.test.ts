import { describe, expect, it, beforeEach } from "vitest";
import { resetMockDb, readMockDb, buildServicesAccessForUser } from "@/services/mock/mock-db";
import { authMockService } from "@/services/mock/auth.mock";
import { cakfestMockService } from "@/services/mock/cakfest.mock";
import { sgaProfileMockService } from "@/services/mock/sga-profile.mock";
import { ACCESS_STATUS, SGA_ACCOUNT_DIVISIONS, SYSTEM_ROLES } from "@/contracts/auth";
import { sgaEventSchema } from "@/contracts/sga-profile";
import { cakfestMatchSchema } from "@/contracts/cakfest";
import { safeHttpUrl, sanitizeInternalRedirect } from "@/utils/url";

describe("SGA SuperApp CMS Contracts, Security & Mock Business Rules", () => {
  beforeEach(() => {
    resetMockDb();
  });

  it("includes 3 unified system roles, 8 divisions, and 4 access statuses", () => {
    expect(SGA_ACCOUNT_DIVISIONS).toEqual([
      "Executive Board",
      "Media And Information",
      "Research And Technology",
      "Public And Community Relations",
      "UKM Development",
      "Business And Partnership",
      "Intellectual And Career Development",
      "Student Advocacy And Welfare",
    ]);
    expect(SYSTEM_ROLES).toEqual(["admin", "user", "service account"]);
    expect(ACCESS_STATUS).toEqual(["approved", "pending", "rejected", "revoked"]);
  });

  it("seeds all 9 Service Accounts with unified role service account", async () => {
    const expectedEmails = [
      "authserviceadmin@sga-cakrawala.org",
      "cakfest@sga-cakrawala.org",
      "sgaprofile@gmail.com",
      "media@cakrawala.com",
      "pr@cakrawala.com",
      "icd@cakrawala.com",
      "bnp@cakrawala.com",
      "advo@cakrawala.com",
      "ukm@cakrawala.com",
    ];
    const res = await authMockService.getUsers(1, 50, undefined, { role: "service account" });
    expect(res.users).toHaveLength(9);
    for (const email of expectedEmails) {
      const found = res.users.find((u) => u.email === email);
      expect(found).toBeDefined();
      expect(found?.role).toBe("service account");
    }
  });

  it("creates user with unified system role & division and updates system role", async () => {
    const created = await authMockService.createUser({
      name: "Tariq Staff",
      email: "tariq@sga-cakrawala.org",
      password: "Password123!",
      role: "user",
      division: "Business And Partnership",
    });

    expect(created.role).toBe("user");
    expect(created.division).toBe("Business And Partnership");

    const promoted = await authMockService.updateUserSystemRole(created.id, "service account");
    expect(promoted.role).toBe("service account");
  });

  it("manages unified RBAC Role systemRole (admin/user/service account) and syncs assigned users", async () => {
    const roles = await authMockService.getRoles();
    const userRole = roles.find((r) => r.name === "user")!;
    expect(userRole.systemRole).toBe("user");
    expect(userRole.assignedAccounts?.some((a) => a.email === "sga.editor@sga-cakrawala.org")).toBe(true);

    await authMockService.updateRoleSystemRole(userRole.id, "admin");
    const dbAfter = readMockDb();
    const sgaEditor = dbAfter.users.find((u) => u.email === "sga.editor@sga-cakrawala.org")!;
    expect(sgaEditor.role).toBe("admin");
  });

  it("projects X-Services-Access only for approved bindings and approved roles", async () => {
    const db = readMockDb();
    const sgaUser = db.users.find((u) => u.email === "sga.editor@sga-cakrawala.org")!;
    const initialAccess = buildServicesAccessForUser(db, sgaUser.id);
    expect(initialAccess["sga-superapp-profile"]?.mission).toContain("read");

    // Revoke user -> sga-superapp-profile binding via Access Binding
    const userRole = db.roles.find((r) => r.name === "user")!;
    const sgaService = db.services.find((s) => s.name === "sga-superapp-profile")!;
    await authMockService.setAccessBindingStatus({
      roleId: userRole.id,
      serviceId: sgaService.id,
      status: "revoked",
      note: "Audit revoke test",
    });

    const afterRevoke = buildServicesAccessForUser(readMockDb(), sgaUser.id);
    expect(afterRevoke["sga-superapp-profile"]).toBeUndefined();

    // Approve again via Access Binding and verify access returns
    await authMockService.setAccessBindingStatus({
      roleId: userRole.id,
      serviceId: sgaService.id,
      status: "approved",
      note: "Re-approved",
    });

    const afterApprove = buildServicesAccessForUser(readMockDb(), sgaUser.id);
    expect(afterApprove["sga-superapp-profile"]?.mission).toContain("read");
  });

  it("prevents Open Redirect and unsafe protocols (SAST/DAST)", () => {
    expect(sanitizeInternalRedirect("/services/sga-profile/home")).toBe("/services/sga-profile/home");
    expect(sanitizeInternalRedirect("//evil.com")).toBe("/catalog");
    expect(sanitizeInternalRedirect("/\\evil.com")).toBe("/catalog");
    expect(sanitizeInternalRedirect("https://evil.com")).toBe("/catalog");
    expect(sanitizeInternalRedirect("javascript:alert(1)")).toBe("/catalog");

    expect(safeHttpUrl("https://linkedin.com/in/test")).toBe("https://linkedin.com/in/test");
    expect(safeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(safeHttpUrl("data:text/html,<script>")).toBeNull();
  });

  it("validates sgaEventSchema rejects end_date before start_date", () => {
    const parsed = sgaEventSchema.safeParse({
      name: "Summit",
      description: "Desc",
      start_date: "2027-05-10T10:00",
      end_date: "2027-05-09T10:00",
      location: "Campus",
      status: "coming soon",
    });
    expect(parsed.success).toBe(false);
  });

  it("validates cakfestMatchSchema rejects identical leftTeamId and rightTeamId", () => {
    const teamId = "01950000-0000-7000-9400-000000000001";
    const parsed = cakfestMatchSchema.safeParse({
      competitionId: "01950000-0000-7000-9200-000000000001",
      stageId: "01950000-0000-7000-9300-000000000001",
      leftTeamId: teamId,
      rightTeamId: teamId,
      startTime: "2027-01-18T14:00",
      endTime: "2027-01-18T15:00",
      location: "GOR",
      status: "scheduled",
      leftScore: 0,
      rightScore: 0,
    });
    expect(parsed.success).toBe(false);
  });

  it("enforces unique team leader and recomputes contestant totalScore + logs", async () => {
    const teamId = "01950000-0000-7000-9400-000000000001";
    await expect(
      cakfestMockService.createTeamMember({
        teamId,
        memberName: "Second Leader",
        role: "leader",
      }),
    ).rejects.toThrow("Satu tim hanya boleh memiliki satu Leader");

    const contestantId = "01950000-0000-7000-9800-000000000001";
    await cakfestMockService.createContestantEvent({
      contestantId,
      value: 5,
      type: "plus",
      detail: "Bonus Q&A",
    });

    const list = await cakfestMockService.getContestants("01950000-0000-7000-9200-000000000002");
    const updated = list.find((c) => c.id === contestantId);
    expect(updated?.totalScore).toBe(93);

    const logs = await cakfestMockService.getSystemLogs();
    expect(logs.logs[0]?.eventDetail).toContain("Skor juri (+5)");
  });

  it("supports snake_case CRUD on sgaProfileMockService", async () => {
    const mission = await sgaProfileMockService.createMission({
      title: "Misi Test",
      description: "Deskripsi Test",
      display_order: 3,
    });
    expect(mission.display_order).toBe(3);
    const all = await sgaProfileMockService.getMissions();
    expect(all.missions.some((m) => m.id === mission.id)).toBe(true);
  });

  it("lists and revokes sessions while protecting the currently active session", async () => {
    const initial = await authMockService.getSessions();
    expect(initial.length).toBeGreaterThanOrEqual(3);

    const current = initial.find((s) => s.isCurrent)!;
    expect(current).toBeDefined();
    await expect(authMockService.revokeSession(current.token)).rejects.toThrow(
      "Tidak dapat mencabut sesi yang sedang aktif digunakan",
    );

    const other = initial.find((s) => !s.isCurrent)!;
    await authMockService.revokeSession(other.token);
    const afterSingle = await authMockService.getSessions();
    expect(afterSingle.some((s) => s.token === other.token)).toBe(false);

    const sgaEditor = afterSingle.find((s) => s.userEmail === "sga.editor@sga-cakrawala.org");
    if (sgaEditor) {
      await authMockService.revokeAllUserSessions(sgaEditor.userId);
      const afterAll = await authMockService.getSessions();
      expect(afterAll.some((s) => s.userId === sgaEditor.userId)).toBe(false);
    }
  });
});
