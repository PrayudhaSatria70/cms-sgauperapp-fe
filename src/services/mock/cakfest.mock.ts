import { ApiClientError, newId, type PaginationMeta } from "@/contracts/common";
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
  ContestantEventType,
  ContestantStatus,
  MatchResult,
  MatchStatus,
  MatchTeamContext,
  ScoringType,
  TeamMemberRole,
} from "@/contracts/cakfest";
import { paginateArray, readMockDb, updateMockDb, type MockDbState } from "./mock-db";

const delay = () => new Promise((r) => setTimeout(r, 70));

function appendSystemLog(db: MockDbState, detail: string) {
  db.cakfestSystemLogs.unshift({
    id: newId(),
    eventDetail: detail,
    actorUserId: db.currentUserId || "system",
    createdAt: new Date().toISOString(),
  });
}

function recomputeContestantScore(db: MockDbState, contestantId: string) {
  const contestant = db.cakfestContestants.find((c) => c.id === contestantId);
  if (!contestant) return;
  const activeStageEvents = db.cakfestContestantEvents.filter(
    (e) => e.contestantId === contestantId && e.stageId === contestant.stageId,
  );
  contestant.totalScore = activeStageEvents.reduce(
    (sum, ev) => (ev.type === "plus" ? sum + ev.value : sum - ev.value),
    0,
  );
}

export const cakfestMockService = {
  // --- Categories ---
  async getCategories(): Promise<CakfestCategory[]> {
    await delay();
    return [...readMockDb().cakfestCategories];
  },

  async createCategory(input: { name: string }): Promise<CakfestCategory> {
    await delay();
    return updateMockDb((db) => {
      if (db.cakfestCategories.some((c) => c.name.toLowerCase() === input.name.toLowerCase())) {
        throw new ApiClientError(409, "Nama kategori Cakfest sudah ada");
      }
      const now = new Date().toISOString();
      const item: CakfestCategory = { id: newId(), name: input.name, createdAt: now, updatedAt: now };
      db.cakfestCategories.push(item);
      return item;
    });
  },

  async updateCategory(id: string, input: { name: string }): Promise<CakfestCategory> {
    await delay();
    return updateMockDb((db) => {
      const item = db.cakfestCategories.find((c) => c.id === id);
      if (!item) throw new ApiClientError(404, "Kategori tidak ditemukan");
      item.name = input.name;
      item.updatedAt = new Date().toISOString();
      return item;
    });
  },

  async deleteCategory(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      if (db.cakfestCompetitions.some((c) => c.categoryId === id)) {
        throw new ApiClientError(400, "Kategori masih dipakai oleh kompetisi");
      }
      db.cakfestCategories = db.cakfestCategories.filter((c) => c.id !== id);
    });
  },

  // --- Timelines ---
  async getTimelines(params?: { page?: number; limit?: number }): Promise<{
    timelines: CakfestTimeline[];
    pagination: PaginationMeta;
  }> {
    await delay();
    const list = [...readMockDb().cakfestTimelines].sort(
      (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
    );
    const paged = paginateArray(list, params?.page, params?.limit ?? 20);
    return { timelines: paged.items, pagination: paged.pagination };
  },

  async createTimeline(input: {
    title: string;
    description: string;
    startDate: string;
    endDate: string;
    location: string;
  }): Promise<CakfestTimeline> {
    await delay();
    return updateMockDb((db) => {
      const now = new Date().toISOString();
      const item: CakfestTimeline = {
        id: newId(),
        ...input,
        startDate: new Date(input.startDate).toISOString(),
        endDate: new Date(input.endDate).toISOString(),
        createdAt: now,
        updatedAt: now,
      };
      db.cakfestTimelines.push(item);
      return item;
    });
  },

  async updateTimeline(
    id: string,
    input: { title: string; description: string; startDate: string; endDate: string; location: string },
  ): Promise<CakfestTimeline> {
    await delay();
    return updateMockDb((db) => {
      const item = db.cakfestTimelines.find((t) => t.id === id);
      if (!item) throw new ApiClientError(404, "Timeline tidak ditemukan");
      Object.assign(item, {
        ...input,
        startDate: new Date(input.startDate).toISOString(),
        endDate: new Date(input.endDate).toISOString(),
        updatedAt: new Date().toISOString(),
      });
      return item;
    });
  },

  async deleteTimeline(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.cakfestTimelines = db.cakfestTimelines.filter((t) => t.id !== id);
    });
  },

  // --- Competitions ---
  async getCompetitions(params?: { page?: number; limit?: number; search?: string }): Promise<{
    competitions: CakfestCompetition[];
    pagination: PaginationMeta;
  }> {
    await delay();
    const db = readMockDb();
    const list = db.cakfestCompetitions
      .filter((c) => (!params?.search ? true : c.title.toLowerCase().includes(params.search.toLowerCase())))
      .map((c) => ({
        ...c,
        category: db.cakfestCategories.find((cat) => cat.id === c.categoryId),
        currentQuota:
          c.scoringType === "head2head"
            ? db.cakfestTeams.filter((t) => t.competitionId === c.id && !t.deletedAt).length
            : db.cakfestContestants.filter((ct) => ct.competitionId === c.id).length,
      }));
    const paged = paginateArray(list, params?.page, params?.limit ?? 10);
    return { competitions: paged.items, pagination: paged.pagination };
  },

  async getCompetitionById(id: string): Promise<CakfestCompetition> {
    await delay();
    const db = readMockDb();
    const comp = db.cakfestCompetitions.find((c) => c.id === id);
    if (!comp) throw new ApiClientError(404, "Kompetisi tidak ditemukan");
    return {
      ...comp,
      category: db.cakfestCategories.find((cat) => cat.id === comp.categoryId),
      currentQuota:
        comp.scoringType === "head2head"
          ? db.cakfestTeams.filter((t) => t.competitionId === comp.id && !t.deletedAt).length
          : db.cakfestContestants.filter((ct) => ct.competitionId === comp.id).length,
    };
  },

  async createCompetition(input: {
    title: string;
    subtitle?: string;
    description: string;
    totalPrize: number;
    registrationPrice: number;
    registrationUrl?: string;
    guideUrl?: string;
    coverUrl: string;
    categoryId: string;
    scoringType: ScoringType;
    maxQuota: number | null;
  }): Promise<CakfestCompetition> {
    await delay();
    return updateMockDb((db) => {
      const now = new Date().toISOString();
      const item: CakfestCompetition = {
        id: newId(),
        title: input.title,
        subtitle: input.subtitle || null,
        description: input.description,
        totalPrize: input.totalPrize,
        registrationPrice: input.registrationPrice,
        registrationUrl: input.registrationUrl || null,
        guideUrl: input.guideUrl || null,
        coverUrl: input.coverUrl,
        categoryId: input.categoryId,
        scoringType: input.scoringType,
        maxQuota: input.maxQuota,
        createdAt: now,
        updatedAt: now,
      };
      db.cakfestCompetitions.unshift(item);
      return item;
    });
  },

  async updateCompetition(
    id: string,
    input: {
      title: string;
      subtitle?: string;
      description: string;
      totalPrize: number;
      registrationPrice: number;
      registrationUrl?: string;
      guideUrl?: string;
      coverUrl: string;
      categoryId: string;
      maxQuota: number | null;
    },
  ): Promise<CakfestCompetition> {
    await delay();
    return updateMockDb((db) => {
      const item = db.cakfestCompetitions.find((c) => c.id === id);
      if (!item) throw new ApiClientError(404, "Kompetisi tidak ditemukan");
      // scoringType immutable — sengaja tidak diubah pada PUT
      Object.assign(item, {
        title: input.title,
        subtitle: input.subtitle || null,
        description: input.description,
        totalPrize: input.totalPrize,
        registrationPrice: input.registrationPrice,
        registrationUrl: input.registrationUrl || null,
        guideUrl: input.guideUrl || null,
        coverUrl: input.coverUrl,
        categoryId: input.categoryId,
        maxQuota: input.maxQuota,
        updatedAt: new Date().toISOString(),
      });
      return item;
    });
  },

  async deleteCompetition(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.cakfestCompetitions = db.cakfestCompetitions.filter((c) => c.id !== id);
    });
  },

  // --- Stages ---
  async getStages(competitionId: string): Promise<CakfestStage[]> {
    await delay();
    return readMockDb()
      .cakfestStages.filter((s) => s.competitionId === competitionId)
      .sort((a, b) => a.order - b.order);
  },

  async createStage(input: { competitionId: string; name: string; order: number }): Promise<CakfestStage> {
    await delay();
    return updateMockDb((db) => {
      if (db.cakfestStages.some((s) => s.competitionId === input.competitionId && s.order === input.order)) {
        throw new ApiClientError(409, `Nomor urut babak (${input.order}) sudah digunakan di lomba ini`);
      }
      const now = new Date().toISOString();
      const item: CakfestStage = { id: newId(), ...input, createdAt: now, updatedAt: now };
      db.cakfestStages.push(item);
      return item;
    });
  },

  async updateStage(id: string, input: { name: string; order: number }): Promise<CakfestStage> {
    await delay();
    return updateMockDb((db) => {
      const item = db.cakfestStages.find((s) => s.id === id);
      if (!item) throw new ApiClientError(404, "Babak tidak ditemukan");
      if (
        db.cakfestStages.some(
          (s) => s.id !== id && s.competitionId === item.competitionId && s.order === input.order,
        )
      ) {
        throw new ApiClientError(409, `Nomor urut babak (${input.order}) bentrok`);
      }
      Object.assign(item, input, { updatedAt: new Date().toISOString() });
      return item;
    });
  },

  async deleteStage(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      if (
        db.cakfestMatches.some((m) => m.stageId === id) ||
        db.cakfestContestants.some((c) => c.stageId === id)
      ) {
        throw new ApiClientError(400, "Babak masih dirujuk oleh pertandingan atau peserta");
      }
      db.cakfestStages = db.cakfestStages.filter((s) => s.id !== id);
    });
  },

  // --- Teams & Members (head2head only) ---
  async getTeams(competitionId: string, includeDeleted = false): Promise<CakfestTeam[]> {
    await delay();
    return readMockDb().cakfestTeams.filter(
      (t) => t.competitionId === competitionId && (includeDeleted || !t.deletedAt),
    );
  },

  async createTeam(input: {
    competitionId: string;
    teamName: string;
    institutionName?: string;
    leaderPhone: string;
    leaderEmail: string;
    logoUrl?: string;
  }): Promise<CakfestTeam> {
    await delay();
    return updateMockDb((db) => {
      const comp = db.cakfestCompetitions.find((c) => c.id === input.competitionId);
      if (!comp || comp.scoringType !== "head2head") {
        throw new ApiClientError(400, "Tim hanya berlaku untuk kompetisi tipe head2head");
      }
      const now = new Date().toISOString();
      const item: CakfestTeam = {
        id: newId(),
        competitionId: input.competitionId,
        teamName: input.teamName,
        institutionName: input.institutionName || null,
        leaderPhone: input.leaderPhone,
        leaderEmail: input.leaderEmail,
        logoUrl: input.logoUrl || null,
        deletedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      db.cakfestTeams.unshift(item);
      return item;
    });
  },

  async updateTeam(
    id: string,
    input: {
      teamName: string;
      institutionName?: string;
      leaderPhone: string;
      leaderEmail: string;
      logoUrl?: string | null;
    },
  ): Promise<CakfestTeam> {
    await delay();
    return updateMockDb((db) => {
      const item = db.cakfestTeams.find((t) => t.id === id && !t.deletedAt);
      if (!item) throw new ApiClientError(404, "Tim tidak ditemukan");
      item.teamName = input.teamName;
      item.institutionName = input.institutionName || null;
      item.leaderPhone = input.leaderPhone;
      item.leaderEmail = input.leaderEmail;
      if (input.logoUrl !== undefined) item.logoUrl = input.logoUrl;
      item.updatedAt = new Date().toISOString();
      return item;
    });
  },

  async deleteTeam(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      const item = db.cakfestTeams.find((t) => t.id === id);
      if (!item) return;
      item.deletedAt = new Date().toISOString();
    });
  },

  async getTeamMembers(teamId: string): Promise<CakfestTeamMember[]> {
    await delay();
    return readMockDb().cakfestTeamMembers.filter((tm) => tm.teamId === teamId);
  },

  async createTeamMember(input: {
    teamId: string;
    memberName: string;
    role: TeamMemberRole;
    studentIdNumber?: string;
  }): Promise<CakfestTeamMember> {
    await delay();
    return updateMockDb((db) => {
      const team = db.cakfestTeams.find((t) => t.id === input.teamId);
      if (!team || team.deletedAt) {
        throw new ApiClientError(400, "Tim tidak aktif atau sudah dihapus");
      }
      if (
        input.role === "leader" &&
        db.cakfestTeamMembers.some((tm) => tm.teamId === input.teamId && tm.role === "leader")
      ) {
        throw new ApiClientError(409, "Satu tim hanya boleh memiliki satu Leader");
      }
      const now = new Date().toISOString();
      const item: CakfestTeamMember = {
        id: newId(),
        teamId: input.teamId,
        memberName: input.memberName,
        role: input.role,
        studentIdNumber: input.studentIdNumber || null,
        idCardProofUrl: null,
        createdAt: now,
        updatedAt: now,
      };
      db.cakfestTeamMembers.push(item);
      return item;
    });
  },

  async deleteTeamMember(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.cakfestTeamMembers = db.cakfestTeamMembers.filter((tm) => tm.id !== id);
    });
  },

  // --- Matches & Match Events (head2head only) ---
  async getMatches(competitionId: string): Promise<CakfestMatch[]> {
    await delay();
    const db = readMockDb();
    return db.cakfestMatches
      .filter((m) => m.competitionId === competitionId)
      .map((m) => ({
        ...m,
        stage: db.cakfestStages.find((s) => s.id === m.stageId),
        leftTeam: db.cakfestTeams.find((t) => t.id === m.leftTeamId),
        rightTeam: db.cakfestTeams.find((t) => t.id === m.rightTeamId),
        winnerTeam: m.winnerTeamId ? db.cakfestTeams.find((t) => t.id === m.winnerTeamId) || null : null,
      }))
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  },

  async createMatch(input: {
    competitionId: string;
    stageId: string;
    leftTeamId: string;
    rightTeamId: string;
    startTime: string;
    endTime: string;
    location: string;
    status: MatchStatus;
    result?: MatchResult | null;
    winnerTeamId?: string | null;
    leftScore: number;
    rightScore: number;
  }): Promise<CakfestMatch> {
    await delay();
    return updateMockDb((db) => {
      const comp = db.cakfestCompetitions.find((c) => c.id === input.competitionId);
      if (!comp || comp.scoringType !== "head2head") {
        throw new ApiClientError(400, "Pertandingan hanya berlaku untuk kompetisi tipe head2head");
      }
      if (input.leftTeamId === input.rightTeamId) {
        throw new ApiClientError(400, "Tim kiri dan tim kanan tidak boleh sama");
      }
      const left = db.cakfestTeams.find((t) => t.id === input.leftTeamId);
      const right = db.cakfestTeams.find((t) => t.id === input.rightTeamId);
      const now = new Date().toISOString();
      const item: CakfestMatch = {
        id: newId(),
        ...input,
        startTime: new Date(input.startTime).toISOString(),
        endTime: new Date(input.endTime).toISOString(),
        result: input.result || null,
        winnerTeamId: input.winnerTeamId || null,
        createdAt: now,
        updatedAt: now,
      };
      db.cakfestMatches.push(item);
      appendSystemLog(db, `Match dibuat: ${left?.teamName ?? "?"} vs ${right?.teamName ?? "?"}`);
      return item;
    });
  },

  async updateMatch(
    id: string,
    input: {
      stageId: string;
      leftTeamId: string;
      rightTeamId: string;
      startTime: string;
      endTime: string;
      location: string;
      status: MatchStatus;
      result?: MatchResult | null;
      winnerTeamId?: string | null;
      leftScore: number;
      rightScore: number;
    },
  ): Promise<CakfestMatch> {
    await delay();
    return updateMockDb((db) => {
      const item = db.cakfestMatches.find((m) => m.id === id);
      if (!item) throw new ApiClientError(404, "Match tidak ditemukan");
      Object.assign(item, {
        ...input,
        startTime: new Date(input.startTime).toISOString(),
        endTime: new Date(input.endTime).toISOString(),
        result: input.result || null,
        winnerTeamId: input.winnerTeamId || null,
        updatedAt: new Date().toISOString(),
      });
      appendSystemLog(db, `Match ${id.slice(-6)} diperbarui (${item.status}, skor ${item.leftScore}-${item.rightScore})`);
      return item;
    });
  },

  async deleteMatch(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.cakfestMatches = db.cakfestMatches.filter((m) => m.id !== id);
      db.cakfestMatchEvents = db.cakfestMatchEvents.filter((me) => me.matchId !== id);
      appendSystemLog(db, `Match ${id.slice(-6)} dihapus beserta seluruh match events`);
    });
  },

  async getMatchEvents(matchId: string): Promise<CakfestMatchEvent[]> {
    await delay();
    return readMockDb()
      .cakfestMatchEvents.filter((me) => me.matchId === matchId)
      .sort((a, b) => a.minute - b.minute);
  },

  async createMatchEvent(input: {
    matchId: string;
    minute: number;
    teamContext: MatchTeamContext;
    detail?: string;
  }): Promise<CakfestMatchEvent> {
    await delay();
    return updateMockDb((db) => {
      const item: CakfestMatchEvent = {
        id: newId(),
        matchId: input.matchId,
        minute: input.minute,
        teamContext: input.teamContext,
        detail: input.detail || null,
        createdAt: new Date().toISOString(),
      };
      db.cakfestMatchEvents.push(item);
      return item;
    });
  },

  async deleteMatchEvent(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.cakfestMatchEvents = db.cakfestMatchEvents.filter((me) => me.id !== id);
    });
  },

  // --- Contestants & Contestant Events (judged only) ---
  async getContestants(competitionId: string): Promise<CakfestContestant[]> {
    await delay();
    const db = readMockDb();
    return db.cakfestContestants
      .filter((c) => c.competitionId === competitionId)
      .map((c) => ({
        ...c,
        stage: db.cakfestStages.find((s) => s.id === c.stageId),
      }))
      .sort((a, b) => b.totalScore - a.totalScore);
  },

  async createContestant(input: {
    competitionId: string;
    stageId: string;
    fullname: string;
    phone: string;
    email: string;
    studentIdNumber?: string;
    status: ContestantStatus;
  }): Promise<CakfestContestant> {
    await delay();
    return updateMockDb((db) => {
      const comp = db.cakfestCompetitions.find((c) => c.id === input.competitionId);
      if (!comp || comp.scoringType !== "judged") {
        throw new ApiClientError(400, "Peserta contestant hanya berlaku untuk kompetisi tipe judged");
      }
      const now = new Date().toISOString();
      const item: CakfestContestant = {
        id: newId(),
        competitionId: input.competitionId,
        stageId: input.stageId,
        fullname: input.fullname,
        phone: input.phone,
        email: input.email,
        studentIdNumber: input.studentIdNumber || null,
        idCardProofUrl: null,
        totalScore: 0,
        finalRank: null,
        status: input.status,
        createdAt: now,
        updatedAt: now,
      };
      db.cakfestContestants.unshift(item);
      return item;
    });
  },

  async updateContestant(
    id: string,
    input: {
      stageId: string;
      fullname: string;
      phone: string;
      email: string;
      studentIdNumber?: string;
      status: ContestantStatus;
      finalRank?: number | null;
    },
  ): Promise<CakfestContestant> {
    await delay();
    return updateMockDb((db) => {
      const item = db.cakfestContestants.find((c) => c.id === id);
      if (!item) throw new ApiClientError(404, "Peserta tidak ditemukan");
      const stageChanged = item.stageId !== input.stageId;
      item.stageId = input.stageId;
      item.fullname = input.fullname;
      item.phone = input.phone;
      item.email = input.email;
      item.studentIdNumber = input.studentIdNumber || null;
      item.status = input.status;
      if (stageChanged) {
        // Aturan bisnis BE: advance babak mereset totalScore = 0 dan finalRank = null
        item.totalScore = 0;
        item.finalRank = null;
      } else if (input.finalRank !== undefined) {
        item.finalRank = input.finalRank;
      }
      item.updatedAt = new Date().toISOString();
      return item;
    });
  },

  async deleteContestant(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      db.cakfestContestants = db.cakfestContestants.filter((c) => c.id !== id);
      db.cakfestContestantEvents = db.cakfestContestantEvents.filter((ce) => ce.contestantId !== id);
    });
  },

  async getContestantEvents(contestantId: string): Promise<CakfestContestantEvent[]> {
    await delay();
    return readMockDb()
      .cakfestContestantEvents.filter((ce) => ce.contestantId === contestantId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createContestantEvent(input: {
    contestantId: string;
    value: number;
    type: ContestantEventType;
    detail?: string;
  }): Promise<CakfestContestantEvent> {
    await delay();
    return updateMockDb((db) => {
      const contestant = db.cakfestContestants.find((c) => c.id === input.contestantId);
      if (!contestant) throw new ApiClientError(404, "Peserta tidak ditemukan");
      const ev: CakfestContestantEvent = {
        id: newId(),
        contestantId: input.contestantId,
        stageId: contestant.stageId, // snapshot stage aktif
        judgeUserId: db.currentUserId || "unknown-judge", // diisi dari x-user-id
        value: input.value,
        type: input.type,
        detail: input.detail || null,
        createdAt: new Date().toISOString(),
      };
      db.cakfestContestantEvents.unshift(ev);
      recomputeContestantScore(db, input.contestantId);
      appendSystemLog(
        db,
        `Skor juri (${input.type === "plus" ? "+" : "-"}${input.value}) dicatat untuk ${contestant.fullname}`,
      );
      return ev;
    });
  },

  async deleteContestantEvent(id: string): Promise<void> {
    await delay();
    updateMockDb((db) => {
      const ev = db.cakfestContestantEvents.find((e) => e.id === id);
      if (!ev) return;
      db.cakfestContestantEvents = db.cakfestContestantEvents.filter((e) => e.id !== id);
      recomputeContestantScore(db, ev.contestantId);
      appendSystemLog(db, `Penilaian juri (${ev.type} ${ev.value}) dihapus dan totalScore dihitung ulang`);
    });
  },

  // --- System Logs (Read-only) ---
  async getSystemLogs(params?: { page?: number; limit?: number; actorUserId?: string }): Promise<{
    logs: CakfestSystemLog[];
    pagination: PaginationMeta;
  }> {
    await delay();
    const db = readMockDb();
    const filtered = db.cakfestSystemLogs.filter((l) =>
      !params?.actorUserId ? true : l.actorUserId.toLowerCase().includes(params.actorUserId.toLowerCase()),
    );
    const paged = paginateArray(filtered, params?.page, params?.limit ?? 15);
    return { logs: paged.items, pagination: paged.pagination };
  },
};

export type {
  ContestantEventType,
  MatchResult,
  MatchStatus,
  MatchTeamContext,
};
