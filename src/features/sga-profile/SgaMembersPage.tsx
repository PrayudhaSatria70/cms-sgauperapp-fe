import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { sgaMemberSchema, type SgaMember } from "@/contracts/sga-profile";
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
  useToast,
  type Column,
} from "@/components/ui";
import { ImageUploadField } from "@/components/media/ImageUploadField";
import { safeHttpUrl } from "@/utils/url";
import type { z } from "zod";

type MemberValues = z.infer<typeof sgaMemberSchema>;

export function SgaMembersPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-profile", "member", "create");
  const canUpdate = hasAccess("sga-superapp-profile", "member", "update");
  const canDelete = hasAccess("sga-superapp-profile", "member", "delete");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SgaMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SgaMember | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const divisionsQuery = useQuery({
    queryKey: ["sga-divisions-lookup"],
    queryFn: () => services.sgaProfile.getDivisions({ limit: 100 }),
  });
  const rolesQuery = useQuery({
    queryKey: ["sga-roles-lookup"],
    queryFn: () => services.sgaProfile.getRoles({ limit: 100 }),
  });

  const membersQuery = useQuery({
    queryKey: ["sga-members", page, search, divisionFilter, roleFilter],
    queryFn: () =>
      services.sgaProfile.getMembers({
        page,
        limit: 10,
        search: search || undefined,
        division_id: divisionFilter || undefined,
        role_id: roleFilter || undefined,
      }),
  });

  const form = useForm<MemberValues>({
    resolver: zodResolver(sgaMemberSchema),
    defaultValues: { fullname: "", division_id: "", role_id: "", linkedin_url: "", image_path: "" },
  });

  const saveMut = useMutation({
    mutationFn: (v: MemberValues) =>
      editing
        ? services.sgaProfile.updateMember(editing.id, { ...v, image_path: imagePreview })
        : services.sgaProfile.createMember({ ...v, image_path: imagePreview || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-members"] });
      toast.success(editing ? "Data anggota diperbarui" : "Anggota baru ditambahkan");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan anggota", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.sgaProfile.deleteMember(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sga-members"] });
      toast.success("Anggota dihapus");
      setDeleteTarget(null);
    },
    onError: (err) => toast.error("Gagal menghapus anggota", err.message),
  });

  const openCreate = () => {
    setEditing(null);
    setImagePreview(null);
    form.reset({
      fullname: "",
      division_id: divisionsQuery.data?.divisions[0]?.id || "",
      role_id: rolesQuery.data?.roles[0]?.id || "",
      linkedin_url: "",
      image_path: "",
    });
    setModalOpen(true);
  };

  const openEdit = (row: SgaMember) => {
    setEditing(row);
    setImagePreview(row.image_path);
    form.reset({
      fullname: row.fullname,
      division_id: row.division_id,
      role_id: row.role_id,
      linkedin_url: row.linkedin_url || "",
      image_path: row.image_path || "",
    });
    setModalOpen(true);
  };

  const columns: Column<SgaMember>[] = [
    {
      key: "member",
      header: "Anggota",
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.image_path ? (
            <img src={r.image_path} alt={r.fullname} className="h-10 w-10 rounded-xl object-cover border border-border" />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan font-bold text-teal text-xs">
              {r.fullname.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="font-semibold text-navy dark:text-white">{r.fullname}</div>
            {safeHttpUrl(r.linkedin_url) ? (
              <a
                href={safeHttpUrl(r.linkedin_url)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-teal hover:underline dark:text-[#7CD7E8]"
              >
                LinkedIn <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span className="text-[11px] text-navy/45 dark:text-[#84AAB5]">Tanpa LinkedIn</span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "division",
      header: "Divisi",
      render: (r) => <Badge tone="neutral">{r.division?.name ?? "—"}</Badge>,
    },
    {
      key: "role",
      header: "Jabatan",
      render: (r) => <Badge tone="info">{r.role?.name ?? "—"}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="SGA Members"
        subtitle="Direktori pengurus SGA lengkap dengan filter divisi/jabatan dan unggah foto WebP."
        actions={
          canCreate ? (
            <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Tambah Anggota
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={membersQuery.data?.members ?? []}
        rowKey={(r) => r.id}
        loading={membersQuery.isLoading}
        search={{
          value: search,
          placeholder: "Cari nama anggota...",
          onChange: (v) => {
            setSearch(v);
            setPage(1);
          },
        }}
        filters={
          <>
            <Select
              value={divisionFilter}
              onChange={(e) => {
                setDivisionFilter(e.target.value);
                setPage(1);
              }}
              className="w-44"
            >
              <option value="">Semua Divisi</option>
              {(divisionsQuery.data?.divisions ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="w-44"
            >
              <option value="">Semua Jabatan</option>
              {(rolesQuery.data?.roles ?? []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </>
        }
        pagination={membersQuery.data ? { ...membersQuery.data.pagination, onPageChange: setPage } : undefined}
        actions={
          canUpdate || canDelete
            ? (row) => (
                <>
                  {canUpdate ? (
                    <Button variant="ghost" size="sm" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(row)} />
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
        title={editing ? "Edit Anggota SGA" : "Tambah Anggota SGA"}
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
            <Label required>Nama Lengkap</Label>
            <Input {...form.register("fullname")} />
            <FieldError message={form.formState.errors.fullname?.message} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>Divisi</Label>
              <Select {...form.register("division_id")}>
                <option value="">Pilih Divisi</option>
                {(divisionsQuery.data?.divisions ?? []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
              <FieldError message={form.formState.errors.division_id?.message} />
            </div>
            <div>
              <Label required>Jabatan</Label>
              <Select {...form.register("role_id")}>
                <option value="">Pilih Jabatan</option>
                {(rolesQuery.data?.roles ?? []).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </Select>
              <FieldError message={form.formState.errors.role_id?.message} />
            </div>
          </div>
          <div>
            <Label>LinkedIn URL</Label>
            <Input {...form.register("linkedin_url")} placeholder="https://linkedin.com/in/..." />
            <FieldError message={form.formState.errors.linkedin_url?.message} />
          </div>
          <ImageUploadField
            label="Foto Profil (members/images)"
            folder="members/images"
            value={imagePreview}
            onChange={(val) => {
              setImagePreview(val ? val.previewUrl : null);
              form.setValue("image_path", val ? val.key : "");
            }}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Anggota?"
        description={`Anggota "${deleteTarget?.fullname}" akan dihapus dari direktori SGA.`}
      />
    </div>
  );
}
