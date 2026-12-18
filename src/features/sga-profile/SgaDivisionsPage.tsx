import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { sgaDivisionSchema, type SgaDivision } from "@/contracts/sga-profile";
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
  useToast,
  type Column,
} from "@/components/ui";
import { formatDate } from "@/utils/date";
import type { z } from "zod";

type DivisionValues = z.infer<typeof sgaDivisionSchema>;

export function SgaDivisionsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-profile", "division", "create");
  const canUpdate = hasAccess("sga-superapp-profile", "division", "update");
  const canDelete = hasAccess("sga-superapp-profile", "division", "delete");

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SgaDivision | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SgaDivision | null>(null);

  const query = useQuery({
    queryKey: ["sga-divisions", search],
    queryFn: () => services.sgaProfile.getDivisions({ search: search || undefined, limit: 50 }),
  });

  const form = useForm<DivisionValues>({
    resolver: zodResolver(sgaDivisionSchema),
    defaultValues: { name: "" },
  });

  const saveMut = useMutation({
    mutationFn: (v: DivisionValues) =>
      editing ? services.sgaProfile.updateDivision(editing.id, v) : services.sgaProfile.createDivision(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-divisions"] });
      toast.success(editing ? "Divisi diperbarui" : "Divisi dibuat");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan divisi", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.sgaProfile.deleteDivision(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-divisions"] });
      toast.success("Divisi dihapus");
      setDeleteTarget(null);
    },
    onError: (err) => toast.error("Gagal menghapus divisi", err.message),
  });

  const columns: Column<SgaDivision & { memberCount: number }>[] = [
    { key: "name", header: "Nama Divisi", render: (r) => <span className="font-semibold text-navy dark:text-white">{r.name}</span> },
    { key: "members", header: "Anggota", render: (r) => <Badge tone="info">{r.memberCount} anggota</Badge> },
    { key: "updated", header: "Diperbarui", render: (r) => <span className="text-xs text-navy/55 dark:text-[#9FC3CC]">{formatDate(r.updated_at)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="SGA Divisions"
        subtitle="Struktur divisi di dalam kabinet Student Government Association."
        actions={
          canCreate ? (
            <Button
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                form.reset({ name: "" });
                setModalOpen(true);
              }}
            >
              Tambah Divisi
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={query.data?.divisions ?? []}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        search={{ value: search, placeholder: "Cari nama divisi...", onChange: setSearch }}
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
                        form.reset({ name: row.name });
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
        title={editing ? "Edit Divisi" : "Tambah Divisi"}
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
            <Label required>Nama Divisi</Label>
            <Input {...form.register("name")} placeholder="Contoh: Riset & Teknologi" />
            <FieldError message={form.formState.errors.name?.message} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Divisi?"
        description={`Divisi "${deleteTarget?.name}" hanya bisa dihapus jika tidak memiliki anggota aktif.`}
      />
    </div>
  );
}
