import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { sgaMissionSchema, type SgaMission } from "@/contracts/sga-profile";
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
  Textarea,
  useToast,
  type Column,
} from "@/components/ui";
import type { z } from "zod";

type MissionValues = z.infer<typeof sgaMissionSchema>;

export function SgaMissionsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-profile", "mission", "create");
  const canUpdate = hasAccess("sga-superapp-profile", "mission", "update");
  const canDelete = hasAccess("sga-superapp-profile", "mission", "delete");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SgaMission | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SgaMission | null>(null);

  const query = useQuery({
    queryKey: ["sga-missions", page, search],
    queryFn: () => services.sgaProfile.getMissions({ page, limit: 10, search: search || undefined }),
  });

  const form = useForm<MissionValues>({
    resolver: zodResolver(sgaMissionSchema) as any,
    defaultValues: { title: "", description: "", display_order: 1 },
  });

  const saveMut = useMutation({
    mutationFn: (v: MissionValues) =>
      editing ? services.sgaProfile.updateMission(editing.id, v) : services.sgaProfile.createMission(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-missions"] });
      toast.success(editing ? "Misi diperbarui" : "Misi ditambahkan");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan misi", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.sgaProfile.deleteMission(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-missions"] });
      toast.success("Misi dihapus");
      setDeleteTarget(null);
    },
    onError: (err) => toast.error("Gagal menghapus misi", err.message),
  });

  const columns: Column<SgaMission>[] = [
    {
      key: "order",
      header: "Urutan",
      render: (r) => <Badge tone="info">#{r.display_order}</Badge>,
    },
    {
      key: "title",
      header: "Judul Misi",
      render: (r) => (
        <div>
          <div className="font-semibold text-navy dark:text-white">{r.title}</div>
          <div className="line-clamp-2 text-xs text-navy/60 dark:text-[#9FC3CC]">{r.description}</div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="SGA Missions"
        subtitle="Daftar misi strategis organisasi dengan pengaturan display_order."
        actions={
          canCreate ? (
            <Button
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                form.reset({ title: "", description: "", display_order: (query.data?.pagination.total ?? 0) + 1 });
                setModalOpen(true);
              }}
            >
              Tambah Misi
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={query.data?.missions ?? []}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        search={{
          value: search,
          placeholder: "Cari judul atau deskripsi misi...",
          onChange: (v) => {
            setSearch(v);
            setPage(1);
          },
        }}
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
                          display_order: row.display_order,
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
        title={editing ? "Edit Misi SGA" : "Tambah Misi SGA"}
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
            <Label required>Judul Misi</Label>
            <Input {...form.register("title")} />
            <FieldError message={form.formState.errors.title?.message} />
          </div>
          <div>
            <Label required>Urutan Tampil (display_order)</Label>
            <Input type="number" min={1} {...form.register("display_order")} />
            <FieldError message={form.formState.errors.display_order?.message} />
          </div>
          <div>
            <Label required>Deskripsi</Label>
            <Textarea rows={4} {...form.register("description")} />
            <FieldError message={form.formState.errors.description?.message} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Misi?"
        description={`Misi "${deleteTarget?.title}" akan dihapus dari daftar profil SGA.`}
      />
    </div>
  );
}
