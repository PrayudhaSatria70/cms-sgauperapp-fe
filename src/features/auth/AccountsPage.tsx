import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, CheckCircle2, KeyRound, Pencil, Plus, Trash2, UserPlus } from "lucide-react";
import {
  SYSTEM_ROLES,
  SGA_ACCOUNT_DIVISIONS,
  banAccountSchema,
  createAccountSchema,
  updateAccountSchema,
  type AuthUser,
} from "@/contracts/auth";
import { services } from "@/services";
import { usePreferences } from "@/app/preferences-context";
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
  const { t } = usePreferences();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<AuthUser | null>(null);
  const [banTarget, setBanTarget] = useState<AuthUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AuthUser | null>(null);
  const [roleDrawerUser, setRoleDrawerUser] = useState<AuthUser | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState("");

  const usersQuery = useQuery({
    queryKey: ["auth-users", page, search, divisionFilter, roleFilter],
    queryFn: () =>
      services.auth.getUsers(page, 10, search || undefined, {
        division: divisionFilter || undefined,
        role: roleFilter || undefined,
      }),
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
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "user",
      division: "Executive Board",
    },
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
      qc.invalidateQueries({ queryKey: ["auth-roles"] });
      toast.success("Akun baru berhasil dibuat");
      setCreateOpen(false);
      createForm.reset({
        name: "",
        email: "",
        password: "",
        role: "user",
        division: "Executive Board",
      });
    },
    onError: (err) => toast.error("Gagal membuat akun", err.message),
  });

  const updateMut = useMutation({
    mutationFn: (v: UpdateValues) => services.auth.updateUser(editUser!.id, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-users"] });
      qc.invalidateQueries({ queryKey: ["auth-roles"] });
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
      header: "Pengguna / User",
      render: (row) => (
        <div>
          <div className="font-semibold text-navy dark:text-white">{row.name}</div>
          <div className="text-xs text-navy/55 dark:text-[#9FC3CC]">{row.email}</div>
        </div>
      ),
    },
    {
      key: "role",
      header: t.auth.systemRole,
      render: (row) => (
        <Badge tone={row.role === "admin" ? "danger" : row.role === "service account" ? "info" : "neutral"}>
          {row.role}
        </Badge>
      ),
    },
    {
      key: "division",
      header: t.auth.division,
      render: (row) => <Badge tone="neutral">{row.division}</Badge>,
    },
    {
      key: "status",
      header: t.common.status,
      render: (row) =>
        row.banned ? (
          <Badge tone="danger">{t.common.banned}</Badge>
        ) : (
          <Badge tone="success">{t.common.active}</Badge>
        ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => <span className="text-xs text-navy/65 dark:text-[#9FC3CC]">{formatDate(row.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.auth.accountsTitle}
        subtitle={t.auth.accountsSubtitle}
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            {t.auth.addAccount}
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
          placeholder: t.auth.searchAccounts,
          onChange: (val) => {
            setSearch(val);
            setPage(1);
          },
        }}
        filters={
          <>
            <Select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="w-48"
            >
              <option value="">{t.auth.allSystemRoles}</option>
              {SYSTEM_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </Select>
            <Select
              value={divisionFilter}
              onChange={(e) => {
                setDivisionFilter(e.target.value);
                setPage(1);
              }}
              className="w-56"
            >
              <option value="">{t.auth.allDivisions}</option>
              {SGA_ACCOUNT_DIVISIONS.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
            </Select>
          </>
        }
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
              title="RBAC Roles"
              icon={<KeyRound className="h-3.5 w-3.5" />}
              onClick={() => setRoleDrawerUser(row)}
            >
              Roles
            </Button>
            <Button
              variant="ghost"
              size="sm"
              title={t.common.edit}
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditUser(row);
                editForm.reset({
                  name: row.name,
                  email: row.email,
                  role: row.role,
                  division: row.division,
                });
              }}
            />
            {row.banned ? (
              <Button
                variant="ghost"
                size="sm"
                title="Unban"
                icon={<CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                onClick={() => unbanMut.mutate(row.id)}
              />
            ) : (
              <Button
                variant="ghost"
                size="sm"
                title="Ban"
                icon={<Ban className="h-3.5 w-3.5 text-warning" />}
                onClick={() => setBanTarget(row)}
              />
            )}
            <Button
              variant="ghost"
              size="sm"
              title={t.common.delete}
              icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
              onClick={() => setDeleteTarget(row)}
            />
          </>
        )}
      />

      {/* Create Modal — System Role + Division */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t.auth.addAccount}
        subtitle="POST /auth/v1/accounts · System role: admin, user, atau service account"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button onClick={createForm.handleSubmit((v) => createMut.mutate(v))} loading={createMut.isPending}>
              {t.common.save}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>{t.auth.systemRole}</Label>
              <Select {...createForm.register("role")}>
                {SYSTEM_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </Select>
              <FieldError message={createForm.formState.errors.role?.message} />
            </div>
            <div>
              <Label required>{t.auth.division}</Label>
              <Select {...createForm.register("division")}>
                {SGA_ACCOUNT_DIVISIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </Select>
              <FieldError message={createForm.formState.errors.division?.message} />
            </div>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editUser)}
        onClose={() => setEditUser(null)}
        title="Edit Akun Pengguna"
        subtitle="PUT /auth/v1/accounts/:userId"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditUser(null)}>
              {t.common.cancel}
            </Button>
            <Button onClick={editForm.handleSubmit((v) => updateMut.mutate(v))} loading={updateMut.isPending}>
              {t.common.saveChanges}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>{t.auth.systemRole}</Label>
              <Select {...editForm.register("role")}>
                {SYSTEM_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </Select>
              <FieldError message={editForm.formState.errors.role?.message} />
            </div>
            <div>
              <Label required>{t.auth.division}</Label>
              <Select {...editForm.register("division")}>
                {SGA_ACCOUNT_DIVISIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </Select>
              <FieldError message={editForm.formState.errors.division?.message} />
            </div>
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
            <Button variant="secondary" onClick={() => setBanTarget(null)}>
              {t.common.cancel}
            </Button>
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
      />

      {/* User Roles Drawer */}
      <Drawer
        open={Boolean(roleDrawerUser)}
        onClose={() => setRoleDrawerUser(null)}
        title={`RBAC Roles: ${roleDrawerUser?.name ?? ""}`}
        subtitle={`${roleDrawerUser?.role ?? ""} · ${roleDrawerUser?.division ?? ""}`}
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
            <div className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">Role Aktif</div>
            {(userRolesQuery.data ?? []).length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-navy/55 dark:text-[#9FC3CC]">
                Pengguna ini belum memiliki role tambahan.
              </p>
            ) : (
              (userRolesQuery.data ?? []).map((ur) => (
                <div
                  key={`${ur.userId}-${ur.roleId}`}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface/60 px-3.5 py-2.5 dark:bg-[#081A21]"
                >
                  <div>
                    <div className="text-sm font-bold text-navy dark:text-white">{ur.roleName || ur.roleId}</div>
                    <div className="text-[11px] text-navy/55 dark:text-[#9FC3CC]">Assigned {formatDate(ur.createdAt)}</div>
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
