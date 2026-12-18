import { useState } from "react";
import { Link, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Layers,
  Plus,
  Swords,
  Trash2,
  Users,
} from "lucide-react";
import {
  CONTESTANT_EVENT_TYPE,
  CONTESTANT_STATUS,
  MATCH_RESULT,
  MATCH_STATUS,
  MATCH_TEAM_CONTEXT,
  TEAM_MEMBER_ROLE,
  type CakfestContestant,
  type CakfestMatch,
  type CakfestTeam,
  type ContestantEventType,
  type ContestantStatus,
  type MatchResult,
  type MatchStatus,
  type MatchTeamContext,
  type TeamMemberRole,
} from "@/contracts/cakfest";
import { services } from "@/services";
import {
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  useToast,
} from "@/components/ui";
import { ImageUploadField } from "@/components/media/ImageUploadField";
import { cn } from "@/utils/cn";
import { formatDateTime, toDatetimeLocalValue } from "@/utils/date";

export function CakfestCompetitionDetailPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const toast = useToast();

  const compQuery = useQuery({
    queryKey: ["cakfest-competition", id],
    queryFn: () => services.cakfest.getCompetitionById(id),
    enabled: Boolean(id),
  });

  const comp = compQuery.data;
  const [tab, setTab] = useState<"stages" | "teams" | "matches" | "contestants">("stages");
  const [includeDeletedTeams, setIncludeDeletedTeams] = useState(false);

  const stagesQuery = useQuery({
    queryKey: ["cakfest-stages", id],
    queryFn: () => services.cakfest.getStages(id),
    enabled: Boolean(id),
  });

  const teamsQuery = useQuery({
    queryKey: ["cakfest-teams", id, includeDeletedTeams],
    queryFn: () => services.cakfest.getTeams(id, includeDeletedTeams),
    enabled: Boolean(id) && comp?.scoringType === "head2head",
  });

  const matchesQuery = useQuery({
    queryKey: ["cakfest-matches", id],
    queryFn: () => services.cakfest.getMatches(id),
    enabled: Boolean(id) && comp?.scoringType === "head2head",
  });

  const contestantsQuery = useQuery({
    queryKey: ["cakfest-contestants", id],
    queryFn: () => services.cakfest.getContestants(id),
    enabled: Boolean(id) && comp?.scoringType === "judged",
  });

  // --- Stage State ---
  const [stageModal, setStageModal] = useState(false);
  const [stageName, setStageName] = useState("");
  const [stageOrder, setStageOrder] = useState(1);

  const createStageMut = useMutation({
    mutationFn: () => services.cakfest.createStage({ competitionId: id, name: stageName, order: Number(stageOrder) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-stages", id] });
      toast.success("Babak ditambahkan");
      setStageModal(false);
    },
    onError: (e) => toast.error("Gagal menambah babak", e.message),
  });

  const deleteStageMut = useMutation({
    mutationFn: (stageId: string) => services.cakfest.deleteStage(stageId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-stages", id] });
      toast.success("Babak dihapus");
    },
    onError: (e) => toast.error("Tidak dapat menghapus babak", e.message),
  });

  // --- Team & Member Drawer State ---
  const [teamModal, setTeamModal] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [institutionName, setInstitutionName] = useState("");
  const [leaderPhone, setLeaderPhone] = useState("");
  const [leaderEmail, setLeaderEmail] = useState("");
  const [teamLogo, setTeamLogo] = useState<string | null>(null);

  const [selectedTeam, setSelectedTeam] = useState<CakfestTeam | null>(null);
  const [memberName, setMemberName] = useState("");
  const [memberRole, setMemberRole] = useState<TeamMemberRole>("core");
  const [memberNim, setMemberNim] = useState("");

  const teamMembersQuery = useQuery({
    queryKey: ["cakfest-team-members", selectedTeam?.id],
    queryFn: () => services.cakfest.getTeamMembers(selectedTeam!.id),
    enabled: Boolean(selectedTeam),
  });

  const createTeamMut = useMutation({
    mutationFn: () =>
      services.cakfest.createTeam({
        competitionId: id,
        teamName,
        institutionName: institutionName || undefined,
        leaderPhone,
        leaderEmail,
        logoUrl: teamLogo || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-teams", id] });
      toast.success("Tim didaftarkan");
      setTeamModal(false);
    },
    onError: (e) => toast.error("Gagal mendaftarkan tim", e.message),
  });

  const deleteTeamMut = useMutation({
    mutationFn: (teamId: string) => services.cakfest.deleteTeam(teamId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-teams", id] });
      toast.success("Tim di-soft delete");
    },
  });

  const addTeamMemberMut = useMutation({
    mutationFn: () =>
      services.cakfest.createTeamMember({
        teamId: selectedTeam!.id,
        memberName,
        role: memberRole,
        studentIdNumber: memberNim || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-team-members", selectedTeam?.id] });
      toast.success("Anggota tim ditambahkan");
      setMemberName("");
      setMemberNim("");
    },
    onError: (e) => toast.error("Gagal menambah anggota tim", e.message),
  });

  // --- Match & Match Event State ---
  const [matchModal, setMatchModal] = useState(false);
  const [editingMatch, setEditingMatch] = useState<CakfestMatch | null>(null);
  const [mStageId, setMStageId] = useState("");
  const [mLeftId, setMLeftId] = useState("");
  const [mRightId, setMRightId] = useState("");
  const [mStart, setMStart] = useState("");
  const [mEnd, setMEnd] = useState("");
  const [mLocation, setMLocation] = useState("");
  const [mStatus, setMStatus] = useState<MatchStatus>("scheduled");
  const [mResult, setMResult] = useState<string>("");
  const [mWinnerId, setMWinnerId] = useState<string>("");
  const [mLeftScore, setMLeftScore] = useState(0);
  const [mRightScore, setMRightScore] = useState(0);

  const [eventMatch, setEventMatch] = useState<CakfestMatch | null>(null);
  const [evMinute, setEvMinute] = useState(1);
  const [evContext, setEvContext] = useState<MatchTeamContext>("left");
  const [evDetail, setEvDetail] = useState("");

  const matchEventsQuery = useQuery({
    queryKey: ["cakfest-match-events", eventMatch?.id],
    queryFn: () => services.cakfest.getMatchEvents(eventMatch!.id),
    enabled: Boolean(eventMatch),
  });

  const saveMatchMut = useMutation({
    mutationFn: () => {
      const payload = {
        stageId: mStageId,
        leftTeamId: mLeftId,
        rightTeamId: mRightId,
        startTime: mStart,
        endTime: mEnd,
        location: mLocation,
        status: mStatus,
        result: (mResult || null) as MatchResult | null,
        winnerTeamId: mWinnerId || null,
        leftScore: Number(mLeftScore),
        rightScore: Number(mRightScore),
      };
      return editingMatch
        ? services.cakfest.updateMatch(editingMatch.id, payload)
        : services.cakfest.createMatch({ competitionId: id, ...payload });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-matches", id] });
      toast.success(editingMatch ? "Match diperbarui & tercatat di log" : "Match dijadwalkan");
      setMatchModal(false);
    },
    onError: (e) => toast.error("Gagal menyimpan match", e.message),
  });

  const addMatchEventMut = useMutation({
    mutationFn: () =>
      services.cakfest.createMatchEvent({
        matchId: eventMatch!.id,
        minute: Number(evMinute),
        teamContext: evContext,
        detail: evDetail || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-match-events", eventMatch?.id] });
      toast.success("Kejadian match dicatat");
      setEvDetail("");
    },
    onError: (e) => toast.error("Gagal mencatat event", e.message),
  });

  // --- Contestants & Jury Scoring (judged) ---
  const [contestantModal, setContestantModal] = useState(false);
  const [editingContestant, setEditingContestant] = useState<CakfestContestant | null>(null);
  const [cStageId, setCStageId] = useState("");
  const [cName, setCName] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cStatus, setCStatus] = useState<ContestantStatus>("active");

  const [scoringContestant, setScoringContestant] = useState<CakfestContestant | null>(null);
  const [scoreValue, setScoreValue] = useState(10);
  const [scoreType, setScoreType] = useState<ContestantEventType>("plus");
  const [scoreDetail, setScoreDetail] = useState("");

  const contestantEventsQuery = useQuery({
    queryKey: ["cakfest-contestant-events", scoringContestant?.id],
    queryFn: () => services.cakfest.getContestantEvents(scoringContestant!.id),
    enabled: Boolean(scoringContestant),
  });

  const saveContestantMut = useMutation({
    mutationFn: () =>
      editingContestant
        ? services.cakfest.updateContestant(editingContestant.id, {
            stageId: cStageId,
            fullname: cName,
            phone: cPhone,
            email: cEmail,
            status: cStatus,
          })
        : services.cakfest.createContestant({
            competitionId: id,
            stageId: cStageId,
            fullname: cName,
            phone: cPhone,
            email: cEmail,
            status: cStatus,
          }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-contestants", id] });
      toast.success(editingContestant ? "Peserta diperbarui" : "Peserta ditambahkan");
      setContestantModal(false);
    },
    onError: (e) => toast.error("Gagal menyimpan peserta", e.message),
  });

  const addScoreMut = useMutation({
    mutationFn: () =>
      services.cakfest.createContestantEvent({
        contestantId: scoringContestant!.id,
        value: Number(scoreValue),
        type: scoreType,
        detail: scoreDetail || undefined,
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["cakfest-contestants", id] });
      await qc.invalidateQueries({ queryKey: ["cakfest-contestant-events", scoringContestant?.id] });
      toast.success("Skor juri dicatat & totalScore dihitung ulang");
      setScoreDetail("");
    },
    onError: (e) => toast.error("Gagal menyimpan skor", e.message),
  });

  if (!comp) {
    return compQuery.isLoading ? <Card>Memuat detail kompetisi...</Card> : <EmptyState title="Kompetisi tidak ditemukan" />;
  }

  const availableTabs =
    comp.scoringType === "head2head"
      ? ([
          { key: "stages", label: "Stages (Babak)", icon: Layers },
          { key: "teams", label: "Teams & Members", icon: Users },
          { key: "matches", label: "Matches & Live Events", icon: Swords },
        ] as const)
      : ([
          { key: "stages", label: "Stages (Babak)", icon: Layers },
          { key: "contestants", label: "Contestants & Jury Scoring", icon: Award },
        ] as const);

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/services/cakfest/competitions"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-teal hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar Kompetisi
        </Link>

        <PageHeader
          title={comp.title}
          subtitle={comp.description}
          badge={
            <Badge tone={comp.scoringType === "head2head" ? "navy" : "info"}>
              Model: {comp.scoringType}
            </Badge>
          }
        />
      </div>

      {/* Adaptive Tab Navigation */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-border bg-white p-1.5 dark:bg-[#0D232B]">
        {availableTabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer",
                active
                  ? "bg-navy text-white shadow-xs"
                  : "text-navy/65 hover:bg-surface hover:text-navy dark:text-[#9FC3CC] dark:hover:bg-white/10 dark:hover:text-white",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: STAGES */}
      {tab === "stages" ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-navy/65 dark:text-[#9FC3CC]">Urutan babak harus unik per kompetisi.</p>
            <Button
              size="sm"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                setStageName("");
                setStageOrder((stagesQuery.data?.length ?? 0) + 1);
                setStageModal(true);
              }}
            >
              Tambah Babak
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(stagesQuery.data ?? []).map((s) => (
              <Card key={s.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Badge tone="info">Order #{s.order}</Badge>
                  <span className="font-bold text-navy dark:text-white">{s.name}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                  onClick={() => deleteStageMut.mutate(s.id)}
                />
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB: TEAMS (head2head) */}
      {tab === "teams" && comp.scoringType === "head2head" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy/75 dark:text-[#CBE3EA] cursor-pointer">
              <input
                type="checkbox"
                checked={includeDeletedTeams}
                onChange={(e) => setIncludeDeletedTeams(e.target.checked)}
                className="accent-teal"
              />
              Tampilkan tim soft-deleted (`includeDeleted=true`)
            </label>
            <Button
              size="sm"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                setTeamName("");
                setInstitutionName("");
                setLeaderPhone("");
                setLeaderEmail("");
                setTeamLogo(null);
                setTeamModal(true);
              }}
            >
              Daftarkan Tim
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {(teamsQuery.data ?? []).map((team) => (
              <Card key={team.id} className={cn("space-y-3", team.deletedAt && "opacity-60 bg-surface")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {team.logoUrl ? (
                      <img src={team.logoUrl} alt={team.teamName} className="h-11 w-11 rounded-xl object-cover border border-border" />
                    ) : null}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base font-bold text-navy dark:text-white">{team.teamName}</h3>
                        {team.deletedAt ? <Badge tone="danger">Soft Deleted</Badge> : null}
                      </div>
                      <p className="text-xs text-navy/60 dark:text-[#9FC3CC]">{team.institutionName || "Independen"}</p>
                    </div>
                  </div>
                  {!team.deletedAt ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                      onClick={() => deleteTeamMut.mutate(team.id)}
                    />
                  ) : null}
                </div>

                <div className="rounded-xl bg-surface/80 px-3 py-2 text-xs text-navy/75 dark:bg-[#081A21] dark:text-[#CBE3EA]">
                  Leader: <strong>{team.leaderEmail}</strong> · {team.leaderPhone}
                </div>

                <div className="flex justify-end">
                  <Button variant="secondary" size="sm" onClick={() => setSelectedTeam(team)}>
                    Kelola Anggota Tim
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB: MATCHES (head2head) */}
      {tab === "matches" && comp.scoringType === "head2head" ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditingMatch(null);
                setMStageId(stagesQuery.data?.[0]?.id || "");
                setMLeftId(teamsQuery.data?.[0]?.id || "");
                setMRightId(teamsQuery.data?.[1]?.id || "");
                setMStart("");
                setMEnd("");
                setMLocation("");
                setMStatus("scheduled");
                setMResult("");
                setMWinnerId("");
                setMLeftScore(0);
                setMRightScore(0);
                setMatchModal(true);
              }}
            >
              Jadwalkan Match
            </Button>
          </div>

          <div className="space-y-3">
            {(matchesQuery.data ?? []).map((m) => (
              <Card key={m.id} className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="info">{m.stage?.name ?? "Stage"}</Badge>
                    <Badge tone={m.status === "ongoing" ? "success" : m.status === "cancelled" ? "danger" : "neutral"}>
                      {m.status}
                    </Badge>
                    {m.result ? <Badge tone="warning">{m.result}</Badge> : null}
                  </div>
                  <div className="font-display text-lg font-bold text-navy dark:text-white">
                    {m.leftTeam?.teamName ?? "?"}{" "}
                    <span className="mx-2 rounded-lg bg-navy px-2.5 py-0.5 text-sm text-white dark:bg-teal">
                      {m.leftScore} : {m.rightScore}
                    </span>{" "}
                    {m.rightTeam?.teamName ?? "?"}
                  </div>
                  <div className="text-xs text-navy/60 dark:text-[#9FC3CC]">
                    {formatDateTime(m.startTime)} · {m.location}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setEventMatch(m)}>
                    Match Events
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingMatch(m);
                      setMStageId(m.stageId);
                      setMLeftId(m.leftTeamId);
                      setMRightId(m.rightTeamId);
                      setMStart(toDatetimeLocalValue(m.startTime));
                      setMEnd(toDatetimeLocalValue(m.endTime));
                      setMLocation(m.location);
                      setMStatus(m.status);
                      setMResult(m.result || "");
                      setMWinnerId(m.winnerTeamId || "");
                      setMLeftScore(m.leftScore);
                      setMRightScore(m.rightScore);
                      setMatchModal(true);
                    }}
                  >
                    Update Skor / Status
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB: CONTESTANTS & JURY SCORING (judged) */}
      {tab === "contestants" && comp.scoringType === "judged" ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditingContestant(null);
                setCStageId(stagesQuery.data?.[0]?.id || "");
                setCName("");
                setCPhone("");
                setCEmail("");
                setCStatus("active");
                setContestantModal(true);
              }}
            >
              Tambah Peserta
            </Button>
          </div>

          <div className="space-y-3">
            {(contestantsQuery.data ?? []).map((c) => (
              <Card key={c.id} className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-navy dark:text-white">{c.fullname}</h3>
                    <Badge tone="info">{c.stage?.name ?? "Stage"}</Badge>
                    <Badge tone={c.status === "winner" ? "success" : c.status === "eliminated" ? "danger" : "neutral"}>
                      {c.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-navy/60 dark:text-[#9FC3CC]">
                    {c.email} · {c.phone}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="rounded-xl bg-cyan/70 px-3.5 py-2 text-center dark:bg-[#0D3A47]">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-teal dark:text-[#7CD7E8]">Total Score</div>
                    <div className="font-display text-xl font-bold text-navy dark:text-white">{c.totalScore}</div>
                  </div>
                  <Button size="sm" onClick={() => setScoringContestant(c)}>
                    Nilai Juri
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setEditingContestant(c);
                      setCStageId(c.stageId);
                      setCName(c.fullname);
                      setCPhone(c.phone);
                      setCEmail(c.email);
                      setCStatus(c.status);
                      setContestantModal(true);
                    }}
                  >
                    Edit / Advance Babak
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* MODALS & DRAWERS */}
      <Modal
        open={stageModal}
        onClose={() => setStageModal(false)}
        title="Tambah Babak (Stage)"
        footer={
          <>
            <Button variant="secondary" onClick={() => setStageModal(false)}>Batal</Button>
            <Button onClick={() => createStageMut.mutate()} loading={createStageMut.isPending}>Simpan</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label required>Nama Babak</Label>
            <Input value={stageName} onChange={(e) => setStageName(e.target.value)} placeholder="Contoh: Perempat Final" />
          </div>
          <div>
            <Label required>Urutan (unik per lomba)</Label>
            <Input type="number" min={1} value={stageOrder} onChange={(e) => setStageOrder(Number(e.target.value))} />
          </div>
        </div>
      </Modal>

      <Modal
        open={teamModal}
        onClose={() => setTeamModal(false)}
        title="Daftarkan Tim (head2head)"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTeamModal(false)}>Batal</Button>
            <Button onClick={() => createTeamMut.mutate()} loading={createTeamMut.isPending}>Daftarkan</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label required>Nama Tim</Label>
            <Input value={teamName} onChange={(e) => setTeamName(e.target.value)} />
          </div>
          <div>
            <Label>Asal Instansi / Fakultas</Label>
            <Input value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>No. HP Leader</Label>
              <Input value={leaderPhone} onChange={(e) => setLeaderPhone(e.target.value)} />
            </div>
            <div>
              <Label required>Email Leader</Label>
              <Input type="email" value={leaderEmail} onChange={(e) => setLeaderEmail(e.target.value)} />
            </div>
          </div>
          <ImageUploadField
            label="Logo Tim (teams/logos)"
            folder="teams/logos"
            value={teamLogo}
            onChange={(v) => setTeamLogo(v ? v.previewUrl : null)}
          />
        </div>
      </Modal>

      <Drawer
        open={Boolean(selectedTeam)}
        onClose={() => setSelectedTeam(null)}
        title={`Anggota Tim: ${selectedTeam?.teamName ?? ""}`}
        subtitle="Maksimal 1 anggota dengan role 'leader' per tim"
      >
        <div className="space-y-5">
          <div className="space-y-3 rounded-xl border border-border bg-surface/60 p-3.5 dark:bg-[#081A21]">
            <div className="text-xs font-bold uppercase tracking-wider text-navy/60 dark:text-[#9FC3CC]">Tambah Anggota</div>
            <Input placeholder="Nama anggota" value={memberName} onChange={(e) => setMemberName(e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <Select value={memberRole} onChange={(e) => setMemberRole(e.target.value as TeamMemberRole)}>
                {TEAM_MEMBER_ROLE.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </Select>
              <Input placeholder="NIM / Student ID" value={memberNim} onChange={(e) => setMemberNim(e.target.value)} />
            </div>
            <Button size="sm" onClick={() => addTeamMemberMut.mutate()} loading={addTeamMemberMut.isPending}>
              Tambah ke Tim
            </Button>
          </div>

          <div className="space-y-2">
            {(teamMembersQuery.data ?? []).map((tm) => (
              <div key={tm.id} className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 dark:bg-[#081A21]">
                <div>
                  <div className="text-sm font-bold text-navy dark:text-white">{tm.memberName}</div>
                  <div className="text-xs text-navy/55 dark:text-[#9FC3CC]">{tm.studentIdNumber || "Tanpa NIM"}</div>
                </div>
                <Badge tone={tm.role === "leader" ? "navy" : "neutral"}>{tm.role}</Badge>
              </div>
            ))}
          </div>
        </div>
      </Drawer>

      <Modal
        open={matchModal}
        onClose={() => setMatchModal(false)}
        title={editingMatch ? "Update Pertandingan" : "Jadwalkan Pertandingan"}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setMatchModal(false)}>Batal</Button>
            <Button onClick={() => saveMatchMut.mutate()} loading={saveMatchMut.isPending}>Simpan Match</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label required>Babak (Stage)</Label>
            <Select value={mStageId} onChange={(e) => setMStageId(e.target.value)}>
              {(stagesQuery.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>Tim Kiri</Label>
              <Select value={mLeftId} onChange={(e) => setMLeftId(e.target.value)}>
                {(teamsQuery.data ?? []).filter((t) => !t.deletedAt).map((t) => (
                  <option key={t.id} value={t.id}>{t.teamName}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Tim Kanan</Label>
              <Select value={mRightId} onChange={(e) => setMRightId(e.target.value)}>
                {(teamsQuery.data ?? []).filter((t) => !t.deletedAt).map((t) => (
                  <option key={t.id} value={t.id}>{t.teamName}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>Mulai</Label>
              <Input type="datetime-local" value={mStart} onChange={(e) => setMStart(e.target.value)} />
            </div>
            <div>
              <Label required>Selesai</Label>
              <Input type="datetime-local" value={mEnd} onChange={(e) => setMEnd(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label required>Lokasi</Label>
              <Input value={mLocation} onChange={(e) => setMLocation(e.target.value)} />
            </div>
            <div>
              <Label required>Status</Label>
              <Select value={mStatus} onChange={(e) => setMStatus(e.target.value as MatchStatus)}>
                {MATCH_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <Label>Hasil (Result)</Label>
              <Select value={mResult} onChange={(e) => setMResult(e.target.value)}>
                <option value="">Belum selesai</option>
                {MATCH_RESULT.map((r) => <option key={r} value={r}>{r}</option>)}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Skor Tim Kiri</Label>
              <Input type="number" min={0} value={mLeftScore} onChange={(e) => setMLeftScore(Number(e.target.value))} />
            </div>
            <div>
              <Label>Skor Tim Kanan</Label>
              <Input type="number" min={0} value={mRightScore} onChange={(e) => setMRightScore(Number(e.target.value))} />
            </div>
            <div>
              <Label>Pemenang (Winner)</Label>
              <Select value={mWinnerId} onChange={(e) => setMWinnerId(e.target.value)}>
                <option value="">Belum ditentukan</option>
                {(teamsQuery.data ?? [])
                  .filter((t) => t.id === mLeftId || t.id === mRightId)
                  .map((t) => (
                    <option key={t.id} value={t.id}>{t.teamName}</option>
                  ))}
              </Select>
            </div>
          </div>
        </div>
      </Modal>

      <Drawer
        open={Boolean(eventMatch)}
        onClose={() => setEventMatch(null)}
        title="Match Events (Kronologis)"
        subtitle={`${eventMatch?.leftTeam?.teamName ?? ""} vs ${eventMatch?.rightTeam?.teamName ?? ""}`}
      >
        <div className="space-y-5">
          <div className="space-y-3 rounded-xl border border-border bg-surface/60 p-3.5 dark:bg-[#081A21]">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Menit ke-</Label>
                <Input type="number" min={0} value={evMinute} onChange={(e) => setEvMinute(Number(e.target.value))} />
              </div>
              <div>
                <Label>Sisi Tim</Label>
                <Select value={evContext} onChange={(e) => setEvContext(e.target.value as MatchTeamContext)}>
                  {MATCH_TEAM_CONTEXT.map((ctx) => <option key={ctx} value={ctx}>{ctx}</option>)}
                </Select>
              </div>
            </div>
            <div>
              <Label>Detail Kejadian</Label>
              <Input placeholder="Contoh: Gol oleh striker" value={evDetail} onChange={(e) => setEvDetail(e.target.value)} />
            </div>
            <Button size="sm" onClick={() => addMatchEventMut.mutate()} loading={addMatchEventMut.isPending}>
              Catat Kejadian
            </Button>
          </div>

          <div className="space-y-2">
            {(matchEventsQuery.data ?? []).map((ev) => (
              <div key={ev.id} className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 dark:bg-[#081A21]">
                <div className="flex items-center gap-3">
                  <Badge tone="navy">{ev.minute}'</Badge>
                  <div>
                    <div className="text-xs font-bold uppercase text-teal dark:text-[#7CD7E8]">{ev.teamContext} team</div>
                    <div className="text-sm text-navy dark:text-white">{ev.detail || "—"}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Drawer>

      <Modal
        open={contestantModal}
        onClose={() => setContestantModal(false)}
        title={editingContestant ? "Edit / Advance Babak Peserta" : "Tambah Peserta (judged)"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setContestantModal(false)}>Batal</Button>
            <Button onClick={() => saveContestantMut.mutate()} loading={saveContestantMut.isPending}>Simpan</Button>
          </>
        }
      >
        <div className="space-y-4">
          {editingContestant && editingContestant.stageId !== cStageId ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Mengubah babak (Advance Stage) akan mereset <strong>totalScore menjadi 0</strong> dan <strong>finalRank menjadi null</strong> sesuai aturan backend.
              </span>
            </div>
          ) : null}
          <div>
            <Label required>Babak Aktif</Label>
            <Select value={cStageId} onChange={(e) => setCStageId(e.target.value)}>
              {(stagesQuery.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <div>
            <Label required>Nama Lengkap / Tim Peserta</Label>
            <Input value={cName} onChange={(e) => setCName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label required>No. HP</Label>
              <Input value={cPhone} onChange={(e) => setCPhone(e.target.value)} />
            </div>
            <div>
              <Label required>Email</Label>
              <Input type="email" value={cEmail} onChange={(e) => setCEmail(e.target.value)} />
            </div>
          </div>
          <div>
            <Label required>Status</Label>
            <Select value={cStatus} onChange={(e) => setCStatus(e.target.value as ContestantStatus)}>
              {CONTESTANT_STATUS.map((st) => <option key={st} value={st}>{st}</option>)}
            </Select>
          </div>
        </div>
      </Modal>

      <Drawer
        open={Boolean(scoringContestant)}
        onClose={() => setScoringContestant(null)}
        title={`Penilaian Juri: ${scoringContestant?.fullname ?? ""}`}
        subtitle="judgeUserId & stageId diisi otomatis oleh backend dari session & stage aktif"
      >
        <div className="space-y-5">
          <div className="space-y-3 rounded-xl border border-border bg-surface/60 p-3.5 dark:bg-[#081A21]">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Tipe</Label>
                <Select value={scoreType} onChange={(e) => setScoreType(e.target.value as ContestantEventType)}>
                  {CONTESTANT_EVENT_TYPE.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </div>
              <div>
                <Label>Nilai</Label>
                <Input type="number" min={1} value={scoreValue} onChange={(e) => setScoreValue(Number(e.target.value))} />
              </div>
            </div>
            <div>
              <Label>Catatan Juri</Label>
              <Input placeholder="Alasan penambahan / pengurangan nilai" value={scoreDetail} onChange={(e) => setScoreDetail(e.target.value)} />
            </div>
            <Button size="sm" onClick={() => addScoreMut.mutate()} loading={addScoreMut.isPending}>
              Submit Skor Juri
            </Button>
          </div>

          <div className="space-y-2">
            {(contestantEventsQuery.data ?? []).map((ev) => (
              <div key={ev.id} className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 dark:bg-[#081A21]">
                <div>
                  <Badge tone={ev.type === "plus" ? "success" : "danger"}>
                    {ev.type === "plus" ? `+${ev.value}` : `-${ev.value}`}
                  </Badge>
                  <div className="mt-1 text-xs text-navy dark:text-white">{ev.detail || "Tanpa catatan"}</div>
                </div>
                <span className="text-[11px] text-navy/50 dark:text-[#9FC3CC]">{formatDateTime(ev.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      </Drawer>
    </div>
  );
}
