import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { SGA_EVENT_STATUS, sgaEventSchema, type SgaEvent, type SgaEventStatus } from "@/contracts/sga-profile";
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
import { formatDateTime, toDatetimeLocalValue } from "@/utils/date";
import type { z } from "zod";

type EventValues = z.infer<typeof sgaEventSchema>;

export function SgaEventsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-profile", "event", "create");
  const canUpdate = hasAccess("sga-superapp-profile", "event", "update");
  const canDelete = hasAccess("sga-superapp-profile", "event", "delete");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SgaEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SgaEvent | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["sga-events", page, search, statusFilter],
    queryFn: () =>
      services.sgaProfile.getEvents({
        page,
        limit: 10,
        search: search || undefined,
        status: (statusFilter || undefined) as SgaEventStatus | undefined,
      }),
  });

  const form = useForm<EventValues>({
    resolver: zodResolver(sgaEventSchema),
    defaultValues: {
      name: "",
      description: "",
      start_date: "",
      end_date: "",
      location: "",
      status: "coming soon",
      registration_link: "",
      logo_path: "",
    },
  });

  const saveMut = useMutation({
    mutationFn: (v: EventValues) =>
      editing
        ? services.sgaProfile.updateEvent(editing.id, { ...v, logo_path: logoPreview })
        : services.sgaProfile.createEvent({ ...v, logo_path: logoPreview || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-events"] });
      toast.success(editing ? "Event diperbarui" : "Event baru dibuat");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan event", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.sgaProfile.deleteEvent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-events"] });
      toast.success("Event dihapus");
      setDeleteTarget(null);
    },
  });

  const statusTone = (status: SgaEventStatus) =>
    status === "ongoing" ? "success" : status === "coming soon" ? "info" : "neutral";

  const columns: Column<SgaEvent>[] = [
    {
      key: "name",
      header: "Event",
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.logo_path ? (
            <img src={r.logo_path} alt={r.name} className="h-11 w-14 rounded-xl object-cover border border-border" />
          ) : null}
          <div>
            <div className="font-semibold text-navy dark:text-white">{r.name}</div>
            <div className="mt-0.5 flex items-center gap-1 text-xs text-navy/60 dark:text-[#9FC3CC]">
              <MapPin className="h-3 w-3" /> {r.location}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "schedule",
      header: "Jadwal",
      render: (r) => (
        <div className="text-xs text-navy/75 dark:text-[#CBE3EA]">
          <div className="flex items-center gap-1">
            <CalendarDays className="h-3 w-3 text-teal" />
            {formatDateTime(r.start_date)}
          </div>
          <div className="text-navy/50 dark:text-[#84AAB5]">s/d {formatDateTime(r.end_date)}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <Badge tone={statusTone(r.status)}>{r.status}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="SGA Events"
        subtitle="Publikasi agenda resmi SGA dengan validasi tanggal dan upload logo WebP."
        actions={
          canCreate ? (
            <Button
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                setLogoPreview(null);
                form.reset({
                  name: "",
                  description: "",
                  start_date: "",
                  end_date: "",
                  location: "",
                  status: "coming soon",
                  registration_link: "",
                  logo_path: "",
                });
                setModalOpen(true);
              }}
            >
              Tambah Event
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={query.data?.events ?? []}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        search={{
          value: search,
          placeholder: "Cari event atau lokasi...",
          onChange: (v) => {
            setSearch(v);
            setPage(1);
          },
        }}
        filters={
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-44"
          >
            <option value="">Semua Status</option>
            {SGA_EVENT_STATUS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        }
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
                        setLogoPreview(row.logo_path);
                        form.reset({
                          name: row.name,
                          description: row.description,
                          start_date: toDatetimeLocalValue(row.start_date),
                          end_date: toDatetimeLocalValue(row.end_date),
                          location: row.location,
                          status: row.status,
                          registration_link: row.registration_link || "",
                          logo_path: row.logo_path || "",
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
        title={editing ? "Edit Event SGA" : "Tambah Event SGA"}
        size="lg"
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
            <Label required>Nama Event</Label>
            <Input {...form.register("name")} />
            <FieldError message={form.formState.errors.name?.message} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>Waktu Mulai</Label>
              <Input type="datetime-local" {...form.register("start_date")} />
              <FieldError message={form.formState.errors.start_date?.message} />
            </div>
            <div>
              <Label required>Waktu Selesai</Label>
              <Input type="datetime-local" {...form.register("end_date")} />
              <FieldError message={form.formState.errors.end_date?.message} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>Lokasi</Label>
              <Input {...form.register("location")} />
              <FieldError message={form.formState.errors.location?.message} />
            </div>
            <div>
              <Label required>Status</Label>
              <Select {...form.register("status")}>
                {SGA_EVENT_STATUS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>Link Pendaftaran</Label>
            <Input {...form.register("registration_link")} placeholder="https://..." />
            <FieldError message={form.formState.errors.registration_link?.message} />
          </div>
          <div>
            <Label required>Deskripsi</Label>
            <Textarea rows={3} {...form.register("description")} />
            <FieldError message={form.formState.errors.description?.message} />
          </div>
          <ImageUploadField
            label="Logo Event (events/logos)"
            folder="events/logos"
            value={logoPreview}
            onChange={(val) => {
              setLogoPreview(val ? val.previewUrl : null);
              form.setValue("logo_path", val ? val.key : "");
            }}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Event?"
        description={`Event "${deleteTarget?.name}" akan dihapus permanen.`}
      />
    </div>
  );
}
