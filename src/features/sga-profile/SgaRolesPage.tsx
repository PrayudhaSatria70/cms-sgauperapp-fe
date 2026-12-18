import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { sgaRoleSchema, type SgaRole } from "@/contracts/sga-profile";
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
import type { z } from "zod";

type RoleValues = z.infer<typeof sgaRoleSchema>;

export function SgaRolesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-profile", "role", "create");
  const canUpdate = hasAccess("sga-superapp-profile", "role", "update");
  const canDelete = hasAccess("sga-superapp-profile", "role", "delete");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SgaRole | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SgaRole | null>(null);

  const query = useQuery({
    queryKey: ["sga-roles"],
    queryFn: () => services.sgaProfile.getRoles({ limit: 50 }),
  });

  const form = useForm<RoleValues>({
    resolver: zodResolver(sgaRoleSchema) as any,
    defaultValues: { name: "", hierarchy_level: 1 },
  });

  const saveMut = useMutation({
    mutationFn: (v: RoleValues) =>
      editing ? services.sgaProfile.updateRole(editing.id, v) : services.sgaProfile.createRole(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-roles"] });
      toast.success(editing ? "Jabatan diperbarui" : "Jabatan dibuat");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan jabatan", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.sgaProfile.deleteRole(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-roles"] });
      toast.success("Jabatan dihapus");
      setDeleteTarget(null);
    },
    onError: (err) => toast.error("Gagal menghapus jabatan", err.message),
  });

  const columns: Column<SgaRole & { memberCount: number }>[] = [
    {
      key: "hierarchy",
      header: "Level Hierarki",
      render: (r) => (
        <Badge tone={r.hierarchy_level === 0 ? "navy" : "info"}>
          Level {r.hierarchy_level} {r.hierarchy_level === 0 ? "(Tertinggi)" : ""}
        </Badge>
      ),
    },
    { key: "name", header: "Nama Jabatan", render: (r) => <span className="font-semibold text-navy dark:text-white">{r.name}</span> },
    { key: "members", header: "Pemegang Jabatan", render: (r) => <span className="text-xs text-navy/65 dark:text-[#9FC3CC]">{r.memberCount} anggota</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="SGA Hierarchy Roles"
        subtitle="Pengaturan jabatan dan hierarchy_level (0 = posisi tertinggi seperti President)."
        actions={
          canCreate ? (
            <Button
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                form.reset({ name: "", hierarchy_level: 1 });
                setModalOpen(true);
              }}
            >
              Tambah Jabatan
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={query.data?.roles ?? []}
        rowKey={(r) => r.id}
        loading={query.isLoading}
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
                        form.reset({ name: row.name, hierarchy_level: row.hierarchy_level });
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
        title={editing ? "Edit Jabatan" : "Tambah Jabatan"}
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
            <Label required>Nama Jabatan</Label>
            <Input {...form.register("name")} placeholder="Contoh: Kepala Divisi" />
            <FieldError message={form.formState.errors.name?.message} />
          </div>
          <div>
            <Label required>Hierarchy Level (0 = tertinggi)</Label>
            <Input type="number" min={0} {...form.register("hierarchy_level")} />
            <FieldError message={form.formState.errors.hierarchy_level?.message} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Jabatan?"
        description={`Jabatan "${deleteTarget?.name}" akan dihapus jika tidak ada anggota yang memakainya.`}
      />
    </div>
  );
}
