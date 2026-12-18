import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { cakfestCategorySchema, type CakfestCategory } from "@/contracts/cakfest";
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
  useToast,
  type Column,
} from "@/components/ui";
import { formatDate } from "@/utils/date";
import type { z } from "zod";

type CategoryValues = z.infer<typeof cakfestCategorySchema>;

export function CakfestCategoriesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-cakfest", "category", "create");
  const canUpdate = hasAccess("sga-superapp-cakfest", "category", "update");
  const canDelete = hasAccess("sga-superapp-cakfest", "category", "delete");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CakfestCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CakfestCategory | null>(null);

  const query = useQuery({
    queryKey: ["cakfest-categories"],
    queryFn: () => services.cakfest.getCategories(),
  });

  const form = useForm<CategoryValues>({
    resolver: zodResolver(cakfestCategorySchema),
    defaultValues: { name: "" },
  });

  const saveMut = useMutation({
    mutationFn: (v: CategoryValues) =>
      editing ? services.cakfest.updateCategory(editing.id, v) : services.cakfest.createCategory(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-categories"] });
      toast.success(editing ? "Kategori diperbarui" : "Kategori ditambahkan");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan kategori", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.cakfest.deleteCategory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cakfest-categories"] });
      toast.success("Kategori dihapus");
      setDeleteTarget(null);
    },
    onError: (err) => toast.error("Gagal menghapus kategori", err.message),
  });

  const columns: Column<CakfestCategory>[] = [
    { key: "name", header: "Nama Kategori", render: (r) => <span className="font-semibold text-navy dark:text-white">{r.name}</span> },
    { key: "created", header: "Dibuat", render: (r) => <span className="text-xs text-navy/55 dark:text-[#9FC3CC]">{formatDate(r.createdAt)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cakfest Categories"
        subtitle="Kategori perlombaan di Cakrawala Festival."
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
        title={editing ? "Edit Kategori" : "Tambah Kategori"}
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
            <Input {...form.register("name")} placeholder="Contoh: Turnamen E-Sports" />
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
        description={`Kategori "${deleteTarget?.name}" hanya bisa dihapus bila tidak dirujuk oleh kompetisi.`}
      />
    </div>
  );
}
