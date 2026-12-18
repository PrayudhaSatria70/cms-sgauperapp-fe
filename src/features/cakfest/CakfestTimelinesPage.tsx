import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { cakfestTimelineSchema, type CakfestTimeline } from "@/contracts/cakfest";
import { services } from "@/services";
import { useAuth } from "@/app/auth-context";
import {
  Button,
  ConfirmDialog,
  DataTable,
  FieldError,
  Input,
  Label,
  Modal,
  PageHeader,
  Textarea,
  useToast,
  type Column,
} from "@/components/ui";
import { formatDateTime, toDatetimeLocalValue } from "@/utils/date";
import type { z } from "zod";

type TimelineValues = z.infer<typeof cakfestTimelineSchema>;

export function CakfestTimelinesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-cakfest", "timeline", "create");
  const canUpdate = hasAccess("sga-superapp-cakfest", "timeline", "update");
  const canDelete = hasAccess("sga-superapp-cakfest", "timeline", "delete");

  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CakfestTimeline | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CakfestTimeline | null>(null);

  const query = useQuery({
    queryKey: ["cakfest-timelines", page],
    queryFn: () => services.cakfest.getTimelines({ page, limit: 10 }),
  });

  const form = useForm<TimelineValues>({
    resolver: zodResolver(cakfestTimelineSchema),
    defaultValues: { title: "", description: "", startDate: "", endDate: "", location: "" },
  });

  const saveMut = useMutation({
    mutationFn: (v: TimelineValues) =>
      editing ? services.cakfest.updateTimeline(editing.id, v) : services.cakfest.createTimeline(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-timelines"] });
      toast.success(editing ? "Agenda diperbarui" : "Agenda ditambahkan");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan agenda", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.cakfest.deleteTimeline(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-timelines"] });
      toast.success("Agenda dihapus");
      setDeleteTarget(null);
    },
  });

  const columns: Column<CakfestTimeline>[] = [
    {
      key: "title",
      header: "Agenda",
      render: (r) => (
        <div>
          <div className="font-semibold text-navy dark:text-white">{r.title}</div>
          <div className="line-clamp-1 text-xs text-navy/60 dark:text-[#9FC3CC]">{r.description}</div>
        </div>
      ),
    },
    {
      key: "schedule",
      header: "Waktu",
      render: (r) => (
        <div className="text-xs text-navy/75 dark:text-[#CBE3EA]">
          <div className="flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5 text-teal" />
            {formatDateTime(r.startDate)}
          </div>
          <div className="text-navy/50 dark:text-[#84AAB5]">s/d {formatDateTime(r.endDate)}</div>
        </div>
      ),
    },
    {
      key: "location",
      header: "Lokasi",
      render: (r) => (
        <span className="inline-flex items-center gap-1 text-xs text-navy/75 dark:text-[#CBE3EA]">
          <MapPin className="h-3.5 w-3.5 text-teal" />
          {r.location}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cakfest Timelines"
        subtitle="Rangkaian jadwal resmi Cakrawala Festival (diurutkan berdasarkan startDate)."
        actions={
          canCreate ? (
            <Button
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                form.reset({ title: "", description: "", startDate: "", endDate: "", location: "" });
                setModalOpen(true);
              }}
            >
              Tambah Agenda
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={query.data?.timelines ?? []}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        pagination={query.data ? { ...query.data.pagination, onPageChange: setPage } : undefined}
        actions={
          canUpdate || canDelete
            ? (row) => (
                <>
                  {canUpdate ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setEditing(row);
                        form.reset({
                          title: row.title,
                          description: row.description,
                          startDate: toDatetimeLocalValue(row.startDate),
                          endDate: toDatetimeLocalValue(row.endDate),
                          location: row.location,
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
              )
            : undefined
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Agenda Timeline" : "Tambah Agenda Timeline"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button onClick={form.handleSubmit((v) => saveMut.mutate(v))} loading={saveMut.isPending}>
              Simpan
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <div>
            <Label required>Judul Agenda</Label>
            <Input {...form.register("title")} />
            <FieldError message={form.formState.errors.title?.message} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>Mulai</Label>
              <Input type="datetime-local" {...form.register("startDate")} />
              <FieldError message={form.formState.errors.startDate?.message} />
            </div>
            <div>
              <Label required>Selesai</Label>
              <Input type="datetime-local" {...form.register("endDate")} />
              <FieldError message={form.formState.errors.endDate?.message} />
            </div>
          </div>
          <div>
            <Label required>Lokasi</Label>
            <Input {...form.register("location")} />
            <FieldError message={form.formState.errors.location?.message} />
          </div>
          <div>
            <Label required>Deskripsi</Label>
            <Textarea rows={3} {...form.register("description")} />
            <FieldError message={form.formState.errors.description?.message} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Agenda?"
        description={`Agenda "${deleteTarget?.title}" akan dihapus dari timeline Cakfest.`}
      />
    </div>
  );
}
