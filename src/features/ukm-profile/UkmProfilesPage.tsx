import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowUpRight, Pencil, Plus, Trash2, Users } from "lucide-react";
import { ukmProfileSchema, type UkmProfile } from "@/contracts/ukm-profile";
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
import type { z } from "zod";

type ProfileValues = z.infer<typeof ukmProfileSchema>;

export function UkmProfilesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { hasAccess } = useAuth();

  const canCreate = hasAccess("sga-superapp-ukm-profile", "profile", "create");
  const canUpdate = hasAccess("sga-superapp-ukm-profile", "profile", "update");
  const canDelete = hasAccess("sga-superapp-ukm-profile", "profile", "delete");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UkmProfile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UkmProfile | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["ukm-categories"],
    queryFn: () => services.ukmProfile.getCategories(),
  });

  const profilesQuery = useQuery({
    queryKey: ["ukm-profiles", page, search, categoryFilter],
    queryFn: () =>
      services.ukmProfile.getProfiles({
        page,
        limit: 10,
        search: search || undefined,
        organization_category_id: categoryFilter || undefined,
      }),
  });

  const form = useForm<ProfileValues>({
    resolver: zodResolver(ukmProfileSchema) as any,
    defaultValues: {
      name: "",
      description: "",
      vision: "",
      membersCount: 10,
      organizationCategoryId: "",
      instagramUrl: "",
      whatsappUrl: "",
      registrationLink: "",
      logoUrl: "",
      coverImageUrl: "",
    },
  });

  const saveMut = useMutation({
    mutationFn: (v: ProfileValues) =>
      editing
        ? services.ukmProfile.updateProfile(editing.id, {
            ...v,
            logoUrl: logoPreview,
            coverImageUrl: coverPreview,
          })
        : services.ukmProfile.createProfile({
            ...v,
            logoUrl: logoPreview || undefined,
            coverImageUrl: coverPreview || undefined,
          }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ukm-profiles"] });
      toast.success(editing ? "Profil UKM diperbarui" : "Profil UKM ditambahkan");
      setModalOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error("Gagal menyimpan profil UKM", err.message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.ukmProfile.deleteProfile(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ukm-profiles"] });
      toast.success("Profil UKM dihapus");
      setDeleteTarget(null);
    },
  });

  const columns: Column<UkmProfile>[] = [
    {
      key: "name",
      header: "UKM",
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.logoUrl ? (
            <img src={r.logoUrl} alt={r.name} className="h-11 w-11 rounded-xl object-cover border border-border" />
          ) : null}
          <div>
            <Link to={`/services/ukm-profile/profiles/${r.id}`} className="font-bold text-navy hover:text-teal dark:text-white dark:hover:text-[#7CD7E8]">
              {r.name}
            </Link>
            <div className="line-clamp-1 text-xs text-navy/60 dark:text-[#9FC3CC]">{r.vision}</div>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Kategori",
      render: (r) => <Badge tone="info">{r.organizationCategory?.name ?? "—"}</Badge>,
    },
    {
      key: "members",
      header: "Anggota",
      render: (r) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy dark:text-white">
          <Users className="h-3.5 w-3.5 text-teal" />
          {r.membersCount}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="UKM Profiles"
        subtitle="Kelola profil induk UKM dan buka workspace detail untuk misi, program, pengurus, serta aktivitas."
        actions={
          canCreate ? (
            <Button
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditing(null);
                setLogoPreview(null);
                setCoverPreview(null);
                form.reset({
                  name: "",
                  description: "",
                  vision: "",
                  membersCount: 20,
                  organizationCategoryId: categoriesQuery.data?.[0]?.id || "",
                  instagramUrl: "",
                  whatsappUrl: "",
                  registrationLink: "",
                });
                setModalOpen(true);
              }}
            >
              Tambah UKM
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        data={profilesQuery.data?.profiles ?? []}
        rowKey={(r) => r.id}
        loading={profilesQuery.isLoading}
        search={{
          value: search,
          placeholder: "Cari nama atau deskripsi UKM...",
          onChange: (v) => {
            setSearch(v);
            setPage(1);
          },
        }}
        filters={
          <Select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-52"
          >
            <option value="">Semua Kategori</option>
            {(categoriesQuery.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        }
        pagination={profilesQuery.data ? { ...profilesQuery.data.pagination, onPageChange: setPage } : undefined}
        actions={(row) => (
          <>
            <Link to={`/services/ukm-profile/profiles/${row.id}`}>
              <Button variant="secondary" size="sm">
                Detail <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            {canUpdate ? (
              <Button
                variant="ghost"
                size="sm"
                icon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditing(row);
                  setLogoPreview(row.logoUrl);
                  setCoverPreview(row.coverImageUrl);
                  form.reset({
                    name: row.name,
                    description: row.description,
                    vision: row.vision,
                    membersCount: row.membersCount,
                    organizationCategoryId: row.organizationCategoryId,
                    instagramUrl: row.instagramUrl || "",
                    whatsappUrl: row.whatsappUrl || "",
                    registrationLink: row.registrationLink || "",
                    logoUrl: row.logoUrl || "",
                    coverImageUrl: row.coverImageUrl || "",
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
        title={editing ? "Edit Profil UKM" : "Tambah Profil UKM"}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button onClick={form.handleSubmit((v) => saveMut.mutate(v))} loading={saveMut.isPending}>
              Simpan Profil
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>Nama UKM</Label>
              <Input {...form.register("name")} />
              <FieldError message={form.formState.errors.name?.message} />
            </div>
            <div>
              <Label required>Kategori</Label>
              <Select {...form.register("organizationCategoryId")}>
                <option value="">Pilih Kategori</option>
                {(categoriesQuery.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <FieldError message={form.formState.errors.organizationCategoryId?.message} />
            </div>
          </div>

          <div>
            <Label required>Visi Organisasi</Label>
            <Input {...form.register("vision")} />
            <FieldError message={form.formState.errors.vision?.message} />
          </div>

          <div>
            <Label required>Deskripsi</Label>
            <Textarea rows={3} {...form.register("description")} />
            <FieldError message={form.formState.errors.description?.message} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>Jumlah Anggota</Label>
              <Input type="number" min={1} {...form.register("membersCount")} />
              <FieldError message={form.formState.errors.membersCount?.message} />
            </div>
            <div>
              <Label>Link Pendaftaran</Label>
              <Input {...form.register("registrationLink")} placeholder="https://..." />
              <FieldError message={form.formState.errors.registrationLink?.message} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>Instagram URL</Label>
              <Input {...form.register("instagramUrl")} placeholder="https://instagram.com/..." />
              <FieldError message={form.formState.errors.instagramUrl?.message} />
            </div>
            <div>
              <Label>WhatsApp URL</Label>
              <Input {...form.register("whatsappUrl")} placeholder="https://wa.me/..." />
              <FieldError message={form.formState.errors.whatsappUrl?.message} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ImageUploadField
              label="Logo UKM (organization_profiles/logos)"
              folder="organization_profiles/logos"
              value={logoPreview}
              onChange={(val) => {
                setLogoPreview(val ? val.previewUrl : null);
                form.setValue("logoUrl", val ? val.key : "");
              }}
            />
            <ImageUploadField
              label="Cover Banner (organization_profiles/covers)"
              folder="organization_profiles/covers"
              value={coverPreview}
              onChange={(val) => {
                setCoverPreview(val ? val.previewUrl : null);
                form.setValue("coverImageUrl", val ? val.key : "");
              }}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Profil UKM?"
        description={`Menghapus "${deleteTarget?.name}" juga akan menghapus misi, program, pengurus, dan dokumentasi terkait.`}
      />
    </div>
  );
}
