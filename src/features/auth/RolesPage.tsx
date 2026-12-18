import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { createRoleSchema, type RoleEntity } from "@/contracts/auth";
import { services } from "@/services";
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
import { formatDate } from "@/utils/date";
import type { z } from "zod";

type RoleValues = z.infer<typeof createRoleSchema>;

export function RolesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RoleEntity | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RoleEntity | null>(null);

  const rolesQuery = useQuery({
    queryKey: ["auth-roles"],
    queryFn: () => services.auth.getRoles(),
  });

  const form = useForm<RoleValues>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: { name: "", description: "" },
  });

  const saveMut = useMutation({
    mutationFn: (v: RoleValues) =>
      editing ? services.auth.updateRole(editing.id, v) : services.auth.createRole(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-roles"] });
      toast.success(editing ? "Role diperbarui" : "Role baru dibuat");
      setModalOpen(false);
      setEditing(null);
      form.reset({ name: "", description: "" });
    },
    onError: (err) => toast.error("Gagal menyimpan role", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.auth.deleteRole(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-roles"] });
      toast.success("Role dihapus");
      setDeleteTarget(null);
    },
    onError: (err) => toast.error("Gagal menghapus role", err.message),
  });

  const columns: Column<RoleEntity>[] = [
    { key: "name", header: "Nama Role", render: (r) => <span className="font-bold text-navy">{r.name}</span> },
    { key: "desc", header: "Deskripsi", render: (r) => <span className="text-navy/70">{r.description || "—"}</span> },
    { key: "createdAt", header: "Dibuat", render: (r) => <span className="text-xs text-navy/55">{formatDate(r.createdAt)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="RBAC Roles"
        subtitle="Kelola daftar role yang akan di-assign ke user dan dipetakan ke izin service."
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              form.reset({ name: "", description: "" });
              setModalOpen(true);
            }}
          >
            Tambah Role
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={rolesQuery.data ?? []}
        rowKey={(r) => r.id}
        loading={rolesQuery.isLoading}
        actions={(row) => (
          <>
            <Button
              variant="ghost"
              size="sm"
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditing(row);
                form.reset({ name: row.name, description: row.description || "" });
                setModalOpen(true);
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
              onClick={() => setDeleteTarget(row)}
            />
          </>
        )}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Role" : "Tambah Role Baru"}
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
            <Label required>Nama Role</Label>
            <Input {...form.register("name")} placeholder="contoh: cakfest-committee" />
            <FieldError message={form.formState.errors.name?.message} />
          </div>
          <div>
            <Label>Deskripsi</Label>
            <Textarea rows={3} {...form.register("description")} placeholder="Ringkasan tanggung jawab role ini..." />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Role?"
        description={`Role "${deleteTarget?.name}" dan seluruh mapping permission-nya akan dihapus.`}
      />
    </div>
  );
}
