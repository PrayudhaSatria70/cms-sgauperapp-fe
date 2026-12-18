import { useState } from "react";
import { Link, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Trash2, Calendar, Briefcase, Target, Camera } from "lucide-react";
import { UKM_PROGRAM_PERIOD, type UkmProgramPeriod } from "@/contracts/ukm-profile";
import { services } from "@/services";
import { useAuth } from "@/app/auth-context";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import { ImageUploadField } from "@/components/media/ImageUploadField";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/date";

type TabKey = "missions" | "programs" | "managements" | "activities";

export function UkmProfileDetailPage() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const [tab, setTab] = useState<TabKey>("missions");
  const [modalOpen, setModalOpen] = useState(false);

  // Local controlled form states for clean per-tab modals
  const [missionContent, setMissionContent] = useState("");
  const [missionOrder, setMissionOrder] = useState(1);

  const [progTitle, setProgTitle] = useState("");
  const [progName, setProgName] = useState("");
  const [progDesc, setProgDesc] = useState("");
  const [progPeriod, setProgPeriod] = useState<UkmProgramPeriod>("Monthly");
  const [progNote, setProgNote] = useState("");

  const [mgmtName, setMgmtName] = useState("");
  const [mgmtDiv, setMgmtDiv] = useState("");
  const [mgmtPos, setMgmtPos] = useState("");

  const [actTitle, setActTitle] = useState("");
  const [actDesc, setActDesc] = useState("");
  const [actDate, setActDate] = useState("");
  const [actPhoto, setActPhoto] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: ["ukm-profile", id],
    queryFn: () => services.ukmProfile.getProfileById(id),
    enabled: Boolean(id),
  });
  const missionsQuery = useQuery({
    queryKey: ["ukm-missions", id],
    queryFn: () => services.ukmProfile.getMissionsByProfile(id),
    enabled: Boolean(id),
  });
  const programsQuery = useQuery({
    queryKey: ["ukm-programs", id],
    queryFn: () => services.ukmProfile.getProgramsByProfile(id),
    enabled: Boolean(id),
  });
  const managementsQuery = useQuery({
    queryKey: ["ukm-managements", id],
    queryFn: () => services.ukmProfile.getManagementsByProfile(id),
    enabled: Boolean(id),
  });
  const activitiesQuery = useQuery({
    queryKey: ["ukm-activities", id],
    queryFn: () => services.ukmProfile.getActivitiesByProfile(id),
    enabled: Boolean(id),
  });

  const createMissionMut = useMutation({
    mutationFn: () =>
      services.ukmProfile.createMission({
        organizationProfileId: id,
        content: missionContent,
        displayOrder: Number(missionOrder),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ukm-missions", id] });
      toast.success("Misi UKM ditambahkan");
      setModalOpen(false);
    },
    onError: (e) => toast.error("Gagal menambah misi", e.message),
  });

  const createProgramMut = useMutation({
    mutationFn: () =>
      services.ukmProfile.createProgram({
        organizationProfileId: id,
        title: progTitle,
        name: progName,
        description: progDesc,
        period: progPeriod,
        note: progNote || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ukm-programs", id] });
      toast.success("Program kerja ditambahkan");
      setModalOpen(false);
    },
    onError: (e) => toast.error("Gagal menambah program", e.message),
  });

  const createMgmtMut = useMutation({
    mutationFn: () =>
      services.ukmProfile.createManagement({
        organizationProfileId: id,
        name: mgmtName,
        division: mgmtDiv,
        position: mgmtPos,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ukm-managements", id] });
      toast.success("Pengurus ditambahkan");
      setModalOpen(false);
    },
    onError: (e) => toast.error("Gagal menambah pengurus", e.message),
  });

  const createActMut = useMutation({
    mutationFn: () =>
      services.ukmProfile.createActivity({
        organizationProfileId: id,
        title: actTitle,
        description: actDesc,
        activityDate: actDate,
        activityPhotoUrl: actPhoto || "",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ukm-activities", id] });
      toast.success("Dokumentasi aktivitas ditambahkan");
      setModalOpen(false);
    },
    onError: (e) => toast.error("Gagal menambah aktivitas", e.message),
  });

  const deleteChildMut = useMutation({
    mutationFn: async (vars: { type: TabKey; itemId: string }) => {
      if (vars.type === "missions") return services.ukmProfile.deleteMission(vars.itemId);
      if (vars.type === "programs") return services.ukmProfile.deleteProgram(vars.itemId);
      if (vars.type === "managements") return services.ukmProfile.deleteManagement(vars.itemId);
      return services.ukmProfile.deleteActivity(vars.itemId);
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: [`ukm-${vars.type}`, id] });
      toast.success("Item berhasil dihapus");
    },
  });

  const profile = profileQuery.data;
  if (!profile) {
    return profileQuery.isLoading ? <Card>Memuat detail UKM...</Card> : <EmptyState title="UKM tidak ditemukan" />;
  }

  const tabs: Array<{ key: TabKey; label: string; count: number; icon: typeof Target }> = [
    { key: "missions", label: "Missions", count: missionsQuery.data?.length ?? 0, icon: Target },
    { key: "programs", label: "Programs", count: programsQuery.data?.length ?? 0, icon: Briefcase },
    { key: "managements", label: "Managements", count: managementsQuery.data?.length ?? 0, icon: Calendar },
    { key: "activities", label: "Activities", count: activitiesQuery.data?.length ?? 0, icon: Camera },
  ];

  const openModalForTab = () => {
    setMissionContent("");
    setMissionOrder((missionsQuery.data?.length ?? 0) + 1);
    setProgTitle("");
    setProgName("");
    setProgDesc("");
    setProgPeriod("Monthly");
    setProgNote("");
    setMgmtName("");
    setMgmtDiv("");
    setMgmtPos("");
    setActTitle("");
    setActDesc("");
    setActDate(new Date().toISOString().slice(0, 10));
    setActPhoto(null);
    setModalOpen(true);
  };

  const canModifyActiveTab =
    (tab === "missions" && hasAccess("sga-superapp-ukm-profile", "mission", "create")) ||
    (tab === "programs" && hasAccess("sga-superapp-ukm-profile", "program", "create")) ||
    (tab === "managements" && hasAccess("sga-superapp-ukm-profile", "management", "create")) ||
    (tab === "activities" && hasAccess("sga-superapp-ukm-profile", "activity", "create"));

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/services/ukm-profile/profiles"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-teal hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Daftar UKM
        </Link>
        <PageHeader
          title={profile.name}
          subtitle={profile.vision}
          badge={<Badge tone="info">{profile.organizationCategory?.name}</Badge>}
          actions={
            canModifyActiveTab ? (
              <Button icon={<Plus className="h-4 w-4" />} onClick={openModalForTab}>
                Tambah {tab === "missions" ? "Misi" : tab === "programs" ? "Program" : tab === "managements" ? "Pengurus" : "Aktivitas"}
              </Button>
            ) : null
          }
        />
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-border bg-white p-1.5 dark:bg-[#0D232B]">
        {tabs.map((t) => {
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
              <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", active ? "bg-white/20" : "bg-surface dark:bg-[#081A21]")}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {tab === "missions" ? (
        <div className="space-y-3">
          {(missionsQuery.data ?? []).map((m) => (
            <Card key={m.id} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Badge tone="info">#{m.displayOrder}</Badge>
                <p className="text-sm font-medium text-navy dark:text-white">{m.content}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                onClick={() => deleteChildMut.mutate({ type: "missions", itemId: m.id })}
              />
            </Card>
          ))}
        </div>
      ) : null}

      {tab === "programs" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(programsQuery.data ?? []).map((p) => (
            <Card key={p.id} className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-navy dark:text-white">{p.title}</h3>
                  <Badge tone="info">{p.period}</Badge>
                </div>
                <p className="mt-1 text-xs font-semibold text-teal dark:text-[#7CD7E8]">{p.name}</p>
                <p className="mt-2 text-xs text-navy/70 dark:text-[#CBE3EA]">{p.description}</p>
                {p.note ? <p className="mt-2 text-[11px] italic text-navy/55 dark:text-[#84AAB5]">Catatan: {p.note}</p> : null}
              </div>
              <div className="flex justify-end border-t border-border pt-2.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-danger"
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => deleteChildMut.mutate({ type: "programs", itemId: p.id })}
                >
                  Hapus
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {tab === "managements" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(managementsQuery.data ?? []).map((mg) => (
            <Card key={mg.id} className="flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-navy dark:text-white">{mg.name}</div>
                <div className="text-xs font-semibold text-teal dark:text-[#7CD7E8]">{mg.position}</div>
                <div className="text-xs text-navy/55 dark:text-[#9FC3CC]">{mg.division}</div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                onClick={() => deleteChildMut.mutate({ type: "managements", itemId: mg.id })}
              />
            </Card>
          ))}
        </div>
      ) : null}

      {tab === "activities" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(activitiesQuery.data ?? []).map((act) => (
            <Card key={act.id} className="overflow-hidden p-0">
              {act.activityPhotoUrl ? (
                <img src={act.activityPhotoUrl} alt={act.title} className="h-44 w-full object-cover" />
              ) : null}
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-navy dark:text-white">{act.title}</h3>
                  <Badge tone="neutral">{formatDate(act.activityDate)}</Badge>
                </div>
                <p className="text-xs text-navy/70 dark:text-[#CBE3EA]">{act.description}</p>
                <div className="flex justify-end pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger"
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => deleteChildMut.mutate({ type: "activities", itemId: act.id })}
                  >
                    Hapus
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {/* Unified Create Modal per Tab */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Tambah Data ${tab}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button
              onClick={() => {
                if (tab === "missions") createMissionMut.mutate();
                else if (tab === "programs") createProgramMut.mutate();
                else if (tab === "managements") createMgmtMut.mutate();
                else createActMut.mutate();
              }}
            >
              Simpan
            </Button>
          </>
        }
      >
        {tab === "missions" ? (
          <div className="space-y-4">
            <div>
              <Label required>Urutan Tampil</Label>
              <Input type="number" min={1} value={missionOrder} onChange={(e) => setMissionOrder(Number(e.target.value))} />
            </div>
            <div>
              <Label required>Isi Misi</Label>
              <Textarea rows={3} value={missionContent} onChange={(e) => setMissionContent(e.target.value)} />
            </div>
          </div>
        ) : null}

        {tab === "programs" ? (
          <div className="space-y-4">
            <div>
              <Label required>Judul Program</Label>
              <Input value={progTitle} onChange={(e) => setProgTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label required>Nama Singkat</Label>
                <Input value={progName} onChange={(e) => setProgName(e.target.value)} />
              </div>
              <div>
                <Label required>Periode</Label>
                <Select value={progPeriod} onChange={(e) => setProgPeriod(e.target.value as UkmProgramPeriod)}>
                  {UKM_PROGRAM_PERIOD.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <Label required>Deskripsi</Label>
              <Textarea rows={3} value={progDesc} onChange={(e) => setProgDesc(e.target.value)} />
            </div>
            <div>
              <Label>Catatan Tambahan</Label>
              <Input value={progNote} onChange={(e) => setProgNote(e.target.value)} />
            </div>
          </div>
        ) : null}

        {tab === "managements" ? (
          <div className="space-y-4">
            <div>
              <Label required>Nama Pengurus</Label>
              <Input value={mgmtName} onChange={(e) => setMgmtName(e.target.value)} />
            </div>
            <div>
              <Label required>Divisi</Label>
              <Input value={mgmtDiv} onChange={(e) => setMgmtDiv(e.target.value)} />
            </div>
            <div>
              <Label required>Jabatan</Label>
              <Input value={mgmtPos} onChange={(e) => setMgmtPos(e.target.value)} />
            </div>
          </div>
        ) : null}

        {tab === "activities" ? (
          <div className="space-y-4">
            <div>
              <Label required>Judul Aktivitas</Label>
              <Input value={actTitle} onChange={(e) => setActTitle(e.target.value)} />
            </div>
            <div>
              <Label required>Tanggal Aktivitas</Label>
              <Input type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} />
            </div>
            <div>
              <Label required>Deskripsi</Label>
              <Textarea rows={3} value={actDesc} onChange={(e) => setActDesc(e.target.value)} />
            </div>
            <ImageUploadField
              label="Foto Aktivitas (organization_activities/images)"
              folder="organization_activities/images"
              required
              value={actPhoto}
              onChange={(val) => setActPhoto(val ? val.previewUrl : null)}
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
