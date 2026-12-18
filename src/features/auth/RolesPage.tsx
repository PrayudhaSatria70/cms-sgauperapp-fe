import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  ACCESS_STATUS,
  createRoleSchema,
  SYSTEM_ROLES,
  type AccessStatus,
  type RoleEntity,
  type SystemRole,
} from "@/contracts/auth";
import { services } from "@/services";
import { useAuth } from "@/app/auth-context";
import { usePreferences } from "@/app/preferences-context";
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
import type { z } from "zod";

type RoleValues = z.infer<typeof createRoleSchema>;

function statusTone(status: AccessStatus): "success" | "warning" | "danger" {
  if (status === "approved") return "success";
  if (status === "pending") return "warning";
  return "danger";
}

export function RolesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { refreshSession } = useAuth();
  const { t } = usePreferences();

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RoleEntity | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RoleEntity | null>(null);

  const rolesQuery = useQuery({
    queryKey: ["auth-roles"],
    queryFn: () => services.auth.getRoles(),
  });

  const form = useForm<RoleValues>({
    resolver: zodResolver(createRoleSchema) as any,
    defaultValues: { name: SYSTEM_ROLES[1], systemRole: "user", description: "", status: "approved" },
  });

  const saveMut = useMutation({
    mutationFn: (v: RoleValues) =>
      editing ? services.auth.updateRole(editing.id, v) : services.auth.createRole(v),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["auth-roles"] });
      await qc.invalidateQueries({ queryKey: ["auth-users"] });
      await refreshSession();
      toast.success(editing ? "Role diperbarui" : "Role baru dibuat");
      setModalOpen(false);
      setEditing(null);
      form.reset({ name: SYSTEM_ROLES[1], systemRole: "user", description: "", status: "approved" });
    },
    onError: (err) => toast.error("Gagal menyimpan role", err.message),
  });

  const systemRoleMut = useMutation({
    mutationFn: (vars: { id: string; systemRole: SystemRole }) =>
      services.auth.updateRoleSystemRole(vars.id, vars.systemRole),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["auth-roles"] });
      await qc.invalidateQueries({ queryKey: ["auth-users"] });
      await refreshSession();
      toast.success("System Role diperbarui");
    },
    onError: (err) => toast.error("Gagal mengubah system role", err.message),
  });

  const roleStatusMut = useMutation({
    mutationFn: (vars: { id: string; status: AccessStatus }) =>
      services.auth.updateRoleStatus(vars.id, vars.status),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["auth-roles"] });
      await refreshSession();
      toast.success("Status role diperbarui");
    },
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

  const filteredRoles = (rolesQuery.data ?? []).filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      (r.description || "").toLowerCase().includes(q) ||
      r.systemRole.toLowerCase().includes(q) ||
      (r.assignedAccounts ?? []).some((a) => a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q))
    );
  });

  // Kolom Unified RBAC Roles: Account, System Role, Deskripsi, Status (+ Action dari DataTable)
  const columns: Column<RoleEntity>[] = [
    {
      key: "account",
      header: "Account",
      render: (r) => (
        <div>
          <div className="font-bold text-navy dark:text-white">{r.name}</div>
          {(r.assignedAccounts ?? []).length > 0 ? (
            <div className="mt-0.5 text-xs text-navy/60 dark:text-[#9FC3CC]">
              {r.assignedAccounts!.map((a) => a.name).join(", ")}
            </div>
          ) : (
            <div className="mt-0.5 text-[11px] text-navy/45 dark:text-[#84AAB5]">Belum di-assign ke akun</div>
          )}
        </div>
      ),
    },
    {
      key: "systemRole",
      header: "System Role",
      render: (r) => (
        <div className="flex items-center gap-2">
          <Badge tone={r.systemRole === "admin" ? "navy" : r.systemRole === "service account" ? "info" : "neutral"}>
            {r.systemRole}
          </Badge>
          <Select
            value={r.systemRole}
            disabled={systemRoleMut.isPending}
            onChange={(e) => systemRoleMut.mutate({ id: r.id, systemRole: e.target.value as SystemRole })}
            className="w-40"
          >
            {SYSTEM_ROLES.map((sr) => (
              <option key={sr} value={sr}>
                {sr}
              </option>
            ))}
          </Select>
        </div>
      ),
    },
    {
      key: "desc",
      header: "Deskripsi",
      render: (r) => <span className="text-navy/75 dark:text-[#CBE3EA]">{r.description || "—"}</span>,
    },
    {
      key: "status",
      header: t.common.status,
      render: (r) => (
        <div className="flex items-center gap-2">
          <Badge tone={statusTone(r.status)}>{t.accessStatus[r.status]}</Badge>
          <Select
            value={r.status}
            onChange={(e) => roleStatusMut.mutate({ id: r.id, status: e.target.value as AccessStatus })}
            className="w-32"
          >
            {ACCESS_STATUS.map((st) => (
              <option key={st} value={st}>
                {t.accessStatus[st]}
              </option>
            ))}
          </Select>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.auth.rolesTitle}
        subtitle={t.auth.rolesSubtitle}
        actions={
          <Button
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              form.reset({ name: SYSTEM_ROLES[1], systemRole: "user", description: "", status: "approved" });
              setModalOpen(true);
            }}
          >
            Tambah Role
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={filteredRoles}
        rowKey={(r) => r.id}
        loading={rolesQuery.isLoading}
        search={{
          value: search,
          placeholder: "Cari role, akun, system role, atau deskripsi...",
          onChange: setSearch,
        }}
        actions={(row) => (
          <>
            <Button
              variant="ghost"
              size="sm"
              title={t.common.edit}
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditing(row);
                form.reset({
                  name: row.name,
                  systemRole: row.systemRole,
                  description: row.description || "",
                  status: row.status,
                });
                setModalOpen(true);
              }}
            />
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit RBAC Role" : "Tambah RBAC Role"}
        subtitle="Kelola Role, System Role (admin / user / service account), Deskripsi, dan Status"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button onClick={form.handleSubmit((v) => saveMut.mutate(v))} loading={saveMut.isPending}>
              {t.common.save}
            </Button>
          </>
        }
      >
        <form className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label required>Account / Role</Label>
              <Input
                {...form.register("name")}
                list="sga-system-roles-datalist"
                placeholder="Contoh: admin / user / service account"
              />
              <datalist id="sga-system-roles-datalist">
                {SYSTEM_ROLES.map((sr) => (
                  <option key={sr} value={sr} />
                ))}
              </datalist>
              <FieldError message={form.formState.errors.name?.message} />
            </div>
            <div>
              <Label required>System Role</Label>
              <Select {...form.register("systemRole")}>
                {SYSTEM_ROLES.map((sr) => (
                  <option key={sr} value={sr}>
                    {sr}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label>Deskripsi</Label>
            <Textarea rows={3} {...form.register("description")} placeholder="Ringkasan tanggung jawab role ini..." />
          </div>

          <div>
            <Label required>{t.common.status}</Label>
            <Select {...form.register("status")}>
              {ACCESS_STATUS.map((st) => (
                <option key={st} value={st}>
                  {t.accessStatus[st]}
                </option>
              ))}
            </Select>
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
