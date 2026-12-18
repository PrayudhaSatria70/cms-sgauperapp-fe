import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ukmCategorySchema, type UkmCategory } from "@/contracts/ukm-profile";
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

type CategoryValues = z.infer<typeof ukmCategorySchema>;

export function UkmCategoriesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-ukm-profile", "category", "create");
  const canUpdate = hasAccess("sga-superapp-ukm-profile", "category", "update");
  const canDelete = hasAccess("sga-superapp-ukm-profile", "category", "delete");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UkmCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UkmCategory | null>(null);

  const query = useQuery({
    queryKey: ["ukm-categories"],
    queryFn: () => services.ukmProfile.getCategories(),
  });

  const form = useForm<CategoryValues>({
    resolver: zodResolver(ukmCategorySchema),
    defaultValues: { name: "" },
  });

  const saveMut = useMutation({
    mutationFn: (v: CategoryValues) =>
      editing ? services.ukmProfile.updateCategory(editing.id, v) : services.ukmProfile.createCategory(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ukm-categories"] });
      toast.success(editing ? "Kategori diperbarui" : "Kategori ditambahkan");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan kategori", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.ukmProfile.deleteCategory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ukm-categories"] });
      toast.success("Kategori dihapus");
      setDeleteTarget(null);
    },
    onError: (err) => toast.error("Gagal menghapus kategori", err.message),
  });

  const columns: Column<UkmCategory & { profileCount: number }>[] = [
    { key: "name", header: "Nama Kategori", render: (r) => <span className="font-semibold text-navy dark:text-white">{r.name}</span> },
    { key: "count", header: "Jumlah UKM", render: (r) => <Badge tone="info">{r.profileCount} UKM</Badge> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="UKM Categories"
        subtitle="Pengelompokan unit kegiatan mahasiswa berdasarkan bidang minat."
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
              Tambah Kategori
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={query.data ?? []}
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
        title={editing ? "Edit Kategori UKM" : "Tambah Kategori UKM"}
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
            <Label required>Nama Kategori</Label>
            <Input {...form.register("name")} placeholder="Contoh: Teknologi & Penalaran" />
            <FieldError message={form.formState.errors.name?.message} />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Kategori?"
        description={`Kategori "${deleteTarget?.name}" hanya dapat dihapus jika belum dipakai oleh profil UKM.`}
      />
    </div>
  );
}
