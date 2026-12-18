import { describe, expect, it, beforeEach } from "vitest";
import { resetMockDb, readMockDb, buildServicesAccessForUser } from "@/services/mock/mock-db";
import { cakfestMockService } from "@/services/mock/cakfest.mock";
import { sgaProfileMockService } from "@/services/mock/sga-profile.mock";
import { sgaEventSchema } from "@/contracts/sga-profile";
import { cakfestMatchSchema } from "@/contracts/cakfest";

describe("SGA SuperApp CMS Contracts & Mock Business Rules", () => {
  beforeEach(() => {
    resetMockDb();
  });

  it("computes X-Services-Access correctly for scoped user", () => {
    const db = readMockDb();
    const sgaUser = db.users.find((u) => u.email === "sga.editor@sga-cakrawala.org")!;
    const access = buildServicesAccessForUser(db, sgaUser.id);
    expect(access["sga-superapp-profile"]?.mission).toContain("read");
    expect(access["sga-superapp-profile"]?.mission).not.toContain("delete");
    expect(access["sga-superapp-cakfest"]).toBeUndefined();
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
    expect(updated?.totalScore).toBe(93); // 88 + 5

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
});
