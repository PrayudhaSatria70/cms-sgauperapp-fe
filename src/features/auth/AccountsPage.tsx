import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, CheckCircle2, KeyRound, Pencil, Plus, Trash2, UserPlus } from "lucide-react";
import {
  banAccountSchema,
  createAccountSchema,
  updateAccountSchema,
  type AuthUser,
} from "@/contracts/auth";
import { services } from "@/services";
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Drawer,
  FieldError,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  useToast,
  type Column,
} from "@/components/ui";
import { formatDate } from "@/utils/date";
import type { z } from "zod";

type CreateValues = z.infer<typeof createAccountSchema>;
type UpdateValues = z.infer<typeof updateAccountSchema>;
type BanValues = z.infer<typeof banAccountSchema>;

export function AccountsPage() {
  const qc = useQueryClient();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<AuthUser | null>(null);
  const [banTarget, setBanTarget] = useState<AuthUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AuthUser | null>(null);
  const [roleDrawerUser, setRoleDrawerUser] = useState<AuthUser | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState("");

  const usersQuery = useQuery({
    queryKey: ["auth-users", page, search],
    queryFn: () => services.auth.getUsers(page, 10, search || undefined),
  });

  const rolesQuery = useQuery({
    queryKey: ["auth-roles"],
    queryFn: () => services.auth.getRoles(),
  });

  const userRolesQuery = useQuery({
    queryKey: ["auth-user-roles", roleDrawerUser?.id],
    queryFn: () => services.auth.getUserRoles(roleDrawerUser!.id),
    enabled: Boolean(roleDrawerUser),
  });

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createAccountSchema) as any,
    defaultValues: { name: "", email: "", password: "", role: "user" },
  });

  const editForm = useForm<UpdateValues>({
    resolver: zodResolver(updateAccountSchema),
  });

  const banForm = useForm<BanValues>({
    resolver: zodResolver(banAccountSchema) as any,
    defaultValues: { banReason: "" },
  });

  const createMut = useMutation({
    mutationFn: (v: CreateValues) => services.auth.createUser(v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-users"] });
      toast.success("Akun baru berhasil dibuat");
      setCreateOpen(false);
      createForm.reset();
    },
    onError: (err) => toast.error("Gagal membuat akun", err.message),
  });

  const updateMut = useMutation({
    mutationFn: (v: UpdateValues) => services.auth.updateUser(editUser!.id, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-users"] });
      toast.success("Data akun diperbarui");
      setEditUser(null);
    },
    onError: (err) => toast.error("Gagal memperbarui akun", err.message),
  });

  const banMut = useMutation({
    mutationFn: (v: BanValues) => services.auth.banUser(banTarget!.id, v.banReason, v.banExpiresIn),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-users"] });
      toast.success("Akun berhasil ditangguhkan");
      setBanTarget(null);
      banForm.reset();
    },
    onError: (err) => toast.error("Gagal ban akun", err.message),
  });

  const unbanMut = useMutation({
    mutationFn: (id: string) => services.auth.unbanUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-users"] });
      toast.success("Penangguhan akun dicabut");
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => services.auth.deleteUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-users"] });
      toast.success("Akun dihapus");
      setDeleteTarget(null);
    },
    onError: (err) => toast.error("Gagal menghapus akun", err.message),
  });

  const assignRoleMut = useMutation({
    mutationFn: () => services.auth.assignUserRole(roleDrawerUser!.id, selectedRoleId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-user-roles", roleDrawerUser?.id] });
      toast.success("Role ditambahkan ke pengguna");
      setSelectedRoleId("");
    },
    onError: (err) => toast.error("Gagal menambahkan role", err.message),
  });

  const removeRoleMut = useMutation({
    mutationFn: (roleId: string) => services.auth.removeUserRole(roleDrawerUser!.id, roleId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-user-roles", roleDrawerUser?.id] });
      toast.success("Role dilepas dari pengguna");
    },
  });

  const columns: Column<AuthUser>[] = [
    {
      key: "name",
      header: "Pengguna",
      render: (row) => (
        <div>
          <div className="font-semibold text-navy">{row.name}</div>
          <div className="text-xs text-navy/55">{row.email}</div>
        </div>
      ),
    },
    {
      key: "role",
      header: "System Role",
      render: (row) => <Badge tone={row.role === "admin" ? "navy" : "info"}>{row.role}</Badge>,
    },
    {
      key: "status",
      header: "Status",
      render: (row) =>
        row.banned ? (
          <Badge tone="danger">Banned</Badge>
        ) : (
          <Badge tone="success">Active</Badge>
        ),
    },
    {
      key: "createdAt",
      header: "Dibuat",
      render: (row) => <span className="text-xs text-navy/65">{formatDate(row.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts Management"
        subtitle="Kelola akun pengguna Better Auth, status penangguhan, dan penugasan RBAC roles."
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Tambah Akun
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={usersQuery.data?.users ?? []}
        rowKey={(r) => r.id}
        loading={usersQuery.isLoading}
        search={{
          value: search,
          placeholder: "Cari nama atau email...",
          onChange: (val) => {
            setSearch(val);
            setPage(1);
          },
        }}
        pagination={
          usersQuery.data
            ? {
                page: usersQuery.data.pagination.currentPage,
                limit: usersQuery.data.pagination.pageSize,
                total: usersQuery.data.pagination.totalUsers,
                totalPages: usersQuery.data.pagination.totalPages,
                onPageChange: setPage,
              }
            : undefined
        }
        actions={(row) => (
          <>
            <Button
              variant="ghost"
              size="sm"
              title="Kelola Roles"
              icon={<KeyRound className="h-3.5 w-3.5" />}
              onClick={() => setRoleDrawerUser(row)}
            >
              Roles
            </Button>
            <Button
              variant="ghost"
              size="sm"
              title="Edit User"
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditUser(row);
                editForm.reset({ name: row.name, email: row.email, role: row.role as "admin" | "user" });
              }}
            />
            {row.banned ? (
              <Button
                variant="ghost"
                size="sm"
                title="Aktifkan Kembali"
                icon={<CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                onClick={() => unbanMut.mutate(row.id)}
              />
            ) : (
              <Button
                variant="ghost"
                size="sm"
                title="Ban User"
                icon={<Ban className="h-3.5 w-3.5 text-warning" />}
                onClick={() => setBanTarget(row)}
              />
            )}
            <Button
              variant="ghost"
              size="sm"
              title="Hapus User"
              icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
              onClick={() => setDeleteTarget(row)}
            />
          </>
        )}
      />

      {/* Create Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Akun Pengguna"
        subtitle="Sesuai skema POST /auth/v1/accounts"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Batal</Button>
            <Button onClick={createForm.handleSubmit((v) => createMut.mutate(v))} loading={createMut.isPending}>
              Simpan Akun
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <div>
            <Label required>Nama Lengkap</Label>
            <Input {...createForm.register("name")} placeholder="Contoh: Budi Santoso" />
            <FieldError message={createForm.formState.errors.name?.message} />
          </div>
          <div>
            <Label required>Email</Label>
            <Input type="email" {...createForm.register("email")} placeholder="budi@sga-cakrawala.org" />
            <FieldError message={createForm.formState.errors.email?.message} />
          </div>
          <div>
            <Label required>Password (min. 8 karakter)</Label>
            <Input type="password" {...createForm.register("password")} placeholder="••••••••" />
            <FieldError message={createForm.formState.errors.password?.message} />
          </div>
          <div>
            <Label>System Role</Label>
            <Select {...createForm.register("role")}>
              <option value="user">user</option>
              <option value="admin">admin</option>
            </Select>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        title="Edit Akun Pengguna"
        subtitle="Menggunakan PUT /auth/v1/accounts/:userId"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditUser(null)}>Batal</Button>
            <Button onClick={editForm.handleSubmit((v) => updateMut.mutate(v))} loading={updateMut.isPending}>
              Simpan Perubahan
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <div>
            <Label required>Nama Lengkap</Label>
            <Input {...editForm.register("name")} />
            <FieldError message={editForm.formState.errors.name?.message} />
          </div>
          <div>
            <Label required>Email</Label>
            <Input type="email" {...editForm.register("email")} />
            <FieldError message={editForm.formState.errors.email?.message} />
          </div>
          <div>
            <Label>System Role</Label>
            <Select {...editForm.register("role")}>
              <option value="user">user</option>
              <option value="admin">admin</option>
            </Select>
          </div>
        </form>
      </Modal>

      {/* Ban Modal */}
      <Modal
        open={Boolean(banTarget)}
        onClose={() => setBanTarget(null)}
        title={`Tangguhkan ${banTarget?.name ?? ""}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setBanTarget(null)}>Batal</Button>
            <Button variant="danger" onClick={banForm.handleSubmit((v) => banMut.mutate(v))} loading={banMut.isPending}>
              Konfirmasi Ban
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <div>
            <Label required>Alasan Penangguhan</Label>
            <Input {...banForm.register("banReason")} placeholder="Contoh: Pelanggaran kebijakan akses" />
            <FieldError message={banForm.formState.errors.banReason?.message} />
          </div>
          <div>
            <Label>Durasi (detik, opsional)</Label>
            <Input type="number" {...banForm.register("banExpiresIn")} placeholder="Kosongkan untuk permanen" />
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Hapus Akun?"
        description={`Akun "${deleteTarget?.name}" beserta seluruh assignment role-nya akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
      />

      {/* User Roles Drawer */}
      <Drawer
        open={Boolean(roleDrawerUser)}
        onClose={() => setRoleDrawerUser(null)}
        title={`Role Pengguna: ${roleDrawerUser?.name ?? ""}`}
        subtitle="Penugasan role menentukan peta X-Services-Access pengguna"
      >
        <div className="space-y-5">
          <div className="flex gap-2">
            <Select value={selectedRoleId} onChange={(e) => setSelectedRoleId(e.target.value)}>
              <option value="">-- Pilih Role untuk Ditambahkan --</option>
              {(rolesQuery.data ?? []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
            <Button
              disabled={!selectedRoleId}
              loading={assignRoleMut.isPending}
              icon={<UserPlus className="h-4 w-4" />}
              onClick={() => assignRoleMut.mutate()}
            >
              Assign
            </Button>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-navy/55">Role Aktif</div>
            {(userRolesQuery.data ?? []).length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-navy/55">
                Pengguna ini belum memiliki role tambahan.
              </p>
            ) : (
              (userRolesQuery.data ?? []).map((ur) => (
                <div
                  key={`${ur.userId}-${ur.roleId}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface/60 px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-sm font-bold text-navy">{ur.roleName || ur.roleId}</div>
                    <div className="text-[11px] text-navy/55">Assigned {formatDate(ur.createdAt)}</div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-danger"
                    onClick={() => removeRoleMut.mutate(ur.roleId)}
                  >
                    Lepas
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </Drawer>
    </div>
  );
}
