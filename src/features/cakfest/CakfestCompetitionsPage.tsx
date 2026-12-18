import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { cakfestCompetitionSchema, SCORING_TYPE, type CakfestCompetition } from "@/contracts/cakfest";
import { services } from "@/services";
import { useAuth } from "@/app/auth-context";
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  FieldError,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  Textarea,
  useToast,
  type Column,
} from "@/components/ui";
import { ImageUploadField } from "@/components/media/ImageUploadField";
import { formatCurrencyIDR } from "@/utils/date";
import type { z } from "zod";

type CompValues = z.infer<typeof cakfestCompetitionSchema>;

export function CakfestCompetitionsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-cakfest", "competition", "create");
  const canUpdate = hasAccess("sga-superapp-cakfest", "competition", "update");
  const canDelete = hasAccess("sga-superapp-cakfest", "competition", "delete");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CakfestCompetition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CakfestCompetition | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["cakfest-categories"],
    queryFn: () => services.cakfest.getCategories(),
  });

  const compQuery = useQuery({
    queryKey: ["cakfest-competitions", page, search],
    queryFn: () => services.cakfest.getCompetitions({ page, limit: 10, search: search || undefined }),
  });

  const form = useForm<CompValues>({
    resolver: zodResolver(cakfestCompetitionSchema) as any,
    defaultValues: {
      title: "",
      subtitle: "",
      description: "",
      totalPrize: 0,
      registrationPrice: 0,
      registrationUrl: "",
      guideUrl: "",
      coverUrl: "",
      categoryId: "",
      scoringType: "head2head",
      maxQuota: null,
    },
  });

  const saveMut = useMutation({
    mutationFn: (v: CompValues) => {
      if (editing) {
        // scoringType immutable: tidak dikirim ke updateCompetition sesuai BE
        const { scoringType: _immutable, ...rest } = v;
        return services.cakfest.updateCompetition(editing.id, {
          ...rest,
          coverUrl: coverPreview || v.coverUrl,
        });
      }
      return services.cakfest.createCompetition({
        ...v,
        coverUrl: coverPreview || v.coverUrl,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-competitions"] });
      toast.success(editing ? "Kompetisi diperbarui" : "Kompetisi baru dibuat");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan kompetisi", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.cakfest.deleteCompetition(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-competitions"] });
      toast.success("Kompetisi dihapus");
      setDeleteTarget(null);
    },
  });

  const columns: Column<CakfestCompetition>[] = [
    {
      key: "title",
      header: "Kompetisi",
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.coverUrl ? (
            <img src={r.coverUrl} alt={r.title} className="h-11 w-16 rounded-xl object-cover border border-border" />
          ) : null}
          <div>
            <Link to={`/services/cakfest/competitions/${r.id}`} className="font-bold text-navy hover:text-teal dark:text-white dark:hover:text-[#7CD7E8]">
              {r.title}
            </Link>
            <div className="text-xs text-navy/60 dark:text-[#9FC3CC]">{r.category?.name ?? "—"}</div>
          </div>
        </div>
      ),
    },
    {
      key: "scoringType",
      header: "Model Penilaian",
      render: (r) => (
        <Badge tone={r.scoringType === "head2head" ? "navy" : "info"}>
          {r.scoringType}
        </Badge>
      ),
    },
    {
      key: "prize",
      header: "Total Hadiah",
      render: (r) => <span className="font-semibold text-navy dark:text-white">{formatCurrencyIDR(r.totalPrize)}</span>,
    },
    {
      key: "quota",
      header: "Kuota",
      render: (r) => (
        <span className="text-xs font-semibold text-navy/75 dark:text-[#CBE3EA]">
          {r.currentQuota ?? 0} / {r.maxQuota ?? "∞"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cakfest Competitions"
        subtitle="Kelola cabang lomba dan masuk ke workspace operasional per lomba (Stages, Matches, atau Jury Scoring)."
        actions={
          canCreate ? (
            <Button
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                setCoverPreview(null);
                form.reset({
                  title: "",
                  subtitle: "",
                  description: "",
                  totalPrize: 5000000,
                  registrationPrice: 150000,
                  registrationUrl: "",
                  guideUrl: "",
                  coverUrl: "",
                  categoryId: categoriesQuery.data?.[0]?.id || "",
                  scoringType: "head2head",
                  maxQuota: 16,
                });
                setModalOpen(true);
              }}
            >
              Buat Kompetisi
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={compQuery.data?.competitions ?? []}
        rowKey={(r) => r.id}
        loading={compQuery.isLoading}
        search={{
          value: search,
          placeholder: "Cari judul lomba...",
          onChange: (v) => {
            setSearch(v);
            setPage(1);
          },
        }}
        pagination={compQuery.data ? { ...compQuery.data.pagination, onPageChange: setPage } : undefined}
        actions={(row) => (
          <>
            <Link to={`/services/cakfest/competitions/${row.id}`}>
              <Button variant="secondary" size="sm">
                Kelola <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            {canUpdate ? (
              <Button
                variant="ghost"
                size="sm"
                icon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditing(row);
                  setCoverPreview(row.coverUrl);
                  form.reset({
                    title: row.title,
                    subtitle: row.subtitle || "",
                    description: row.description,
                    totalPrize: row.totalPrize,
                    registrationPrice: row.registrationPrice,
                    registrationUrl: row.registrationUrl || "",
                    guideUrl: row.guideUrl || "",
                    coverUrl: row.coverUrl,
                    categoryId: row.categoryId,
                    scoringType: row.scoringType,
                    maxQuota: row.maxQuota ?? undefined,
                  });
                  setModalOpen(true);
                }}
              />
            ) : null}
            {canDelete ? (
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                onClick={() => setDeleteTarget(row)}
              />
            ) : null}
          </>
        )}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Kompetisi" : "Buat Kompetisi Baru"}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button onClick={form.handleSubmit((v) => saveMut.mutate(v))} loading={saveMut.isPending}>
              Simpan Kompetisi
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>Judul Lomba</Label>
              <Input {...form.register("title")} />
              <FieldError message={form.formState.errors.title?.message} />
            </div>
            <div>
              <Label required>Kategori</Label>
              <Select {...form.register("categoryId")}>
                <option value="">Pilih Kategori</option>
                {(categoriesQuery.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
              <FieldError message={form.formState.errors.categoryId?.message} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>Subjudul</Label>
              <Input {...form.register("subtitle")} />
            </div>
            <div>
              <Label required>Model Penilaian (scoringType)</Label>
              {editing ? (
                <div className="flex h-9 items-center justify-between rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-navy dark:bg-[#081A21] dark:text-white">
                  <span>{editing.scoringType}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-navy/55 dark:text-[#9FC3CC]">
                    <Lock className="h-3 w-3" /> Immutable
                  </span>
                </div>
              ) : (
                <Select {...form.register("scoringType")}>
                  {SCORING_TYPE.map((t) => (
                    <option key={t} value={t}>
                      {t === "head2head" ? "head2head (Tim & Pertandingan)" : "judged (Peserta & Skor Juri)"}
                    </option>
                  ))}
                </Select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label required>Total Hadiah (IDR)</Label>
              <Input type="number" min={0} {...form.register("totalPrize")} />
              <FieldError message={form.formState.errors.totalPrize?.message} />
            </div>
            <div>
              <Label required>Biaya Daftar (IDR)</Label>
              <Input type="number" min={0} {...form.register("registrationPrice")} />
              <FieldError message={form.formState.errors.registrationPrice?.message} />
            </div>
            <div>
              <Label>Kuota Maksimal (opsional)</Label>
              <Input type="number" min={1} placeholder="Kosong = tanpa batas" {...form.register("maxQuota")} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>URL Pendaftaran</Label>
              <Input {...form.register("registrationUrl")} placeholder="https://..." />
              <FieldError message={form.formState.errors.registrationUrl?.message} />
            </div>
            <div>
              <Label>URL Guidebook</Label>
              <Input {...form.register("guideUrl")} placeholder="https://..." />
              <FieldError message={form.formState.errors.guideUrl?.message} />
            </div>
          </div>

          <div>
            <Label required>Deskripsi</Label>
            <Textarea rows={3} {...form.register("description")} />
            <FieldError message={form.formState.errors.description?.message} />
          </div>

          <ImageUploadField
            label="Cover Kompetisi (competitions/covers)"
            folder="competitions/covers"
            required
            value={coverPreview}
            onChange={(val) => {
              setCoverPreview(val ? val.previewUrl : null);
              form.setValue("coverUrl", val ? val.previewUrl : "");
            }}
          />
          <FieldError message={form.formState.errors.coverUrl?.message} />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Kompetisi?"
        description={`Kompetisi "${deleteTarget?.title}" akan dihapus.`}
      />
    </div>
  );
}
