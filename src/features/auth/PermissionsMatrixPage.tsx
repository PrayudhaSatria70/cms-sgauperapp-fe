import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Shield, Trash2 } from "lucide-react";
import { services } from "@/services";
import { useAuth } from "@/app/auth-context";
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select, useToast } from "@/components/ui";

export function PermissionsMatrixPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { refreshSession } = useAuth();

  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [modalType, setModalType] = useState<"service" | "resource" | "action" | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [descInput, setDescInput] = useState("");
  const [resServiceId, setResServiceId] = useState("");

  const rolesQuery = useQuery({ queryKey: ["auth-roles"], queryFn: () => services.auth.getRoles() });
  const servicesQuery = useQuery({ queryKey: ["auth-services"], queryFn: () => services.auth.getServices() });
  const resourcesQuery = useQuery({ queryKey: ["auth-resources"], queryFn: () => services.auth.getResources() });
  const actionsQuery = useQuery({ queryKey: ["auth-actions"], queryFn: () => services.auth.getActions() });
  const permsQuery = useQuery({ queryKey: ["auth-role-perms"], queryFn: () => services.auth.getRolePermissions() });

  const activeRoleId = selectedRoleId || rolesQuery.data?.[0]?.id || "";
  const activeServiceId = selectedServiceId || servicesQuery.data?.[0]?.id || "";

  const filteredResources = useMemo(
    () => (resourcesQuery.data ?? []).filter((r) => r.serviceId === activeServiceId),
    [resourcesQuery.data, activeServiceId],
  );

  const permLookup = useMemo(() => {
    const set = new Set<string>();
    for (const p of permsQuery.data ?? []) {
      set.add(`${p.roleId}:${p.serviceId}:${p.resourceId}:${p.actionId}`);
    }
    return set;
  }, [permsQuery.data]);

  const toggleMut = useMutation({
    mutationFn: (vars: { resourceId: string; actionId: string }) =>
      services.auth.toggleRolePermission({
        roleId: activeRoleId,
        serviceId: activeServiceId,
        resourceId: vars.resourceId,
        actionId: vars.actionId,
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["auth-role-perms"] });
      await refreshSession();
      toast.success("Matriks izin diperbarui");
    },
    onError: (err) => toast.error("Gagal mengubah permission", err.message),
  });

  const createRegistryMut = useMutation({
    mutationFn: async () => {
      if (modalType === "service") return services.auth.createService({ name: nameInput, description: descInput });
      if (modalType === "resource") {
        return services.auth.createResource({
          serviceId: resServiceId || activeServiceId,
          name: nameInput,
          description: descInput,
        });
      }
      return services.auth.createAction({ name: nameInput, description: descInput });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-services"] });
      qc.invalidateQueries({ queryKey: ["auth-resources"] });
      qc.invalidateQueries({ queryKey: ["auth-actions"] });
      toast.success("Registry berhasil ditambahkan");
      setModalType(null);
      setNameInput("");
      setDescInput("");
    },
    onError: (err) => toast.error("Gagal menambah registry", err.message),
  });

  const deleteResourceMut = useMutation({
    mutationFn: (id: string) => services.auth.deleteResource(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-resources"] });
      qc.invalidateQueries({ queryKey: ["auth-role-perms"] });
      toast.success("Resource dihapus");
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Registry & Permissions Matrix"
        subtitle="Kelola microservices, resources, actions, dan matriks izin Role × Resource × Action."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setModalType("service")}>
              Service
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={() => {
                setResServiceId(activeServiceId);
                setModalType("resource");
              }}
            >
              Resource
            </Button>
            <Button variant="secondary" size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setModalType("action")}>
              Action
            </Button>
          </div>
        }
      />

      {/* Selector Bar */}
      <Card className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label>Pilih Role yang Diatur</Label>
          <Select value={activeRoleId} onChange={(e) => setSelectedRoleId(e.target.value)}>
            {(rolesQuery.data ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Filter Microservice</Label>
          <Select value={activeServiceId} onChange={(e) => setSelectedServiceId(e.target.value)}>
            {(servicesQuery.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Matrix Table */}
      <Card className="p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border bg-surface/60 px-5 py-3.5 dark:bg-[#091A21]">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-navy dark:text-white">
            <Shield className="h-4 w-4 text-teal" />
            Permission Matrix
          </div>
          <Badge tone="info">{filteredResources.length} resource</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-surface/40 text-xs font-bold uppercase tracking-wider text-navy/60 dark:bg-[#091A21]/70 dark:text-[#9FC3CC]">
                <th className="px-5 py-3 text-left">Resource</th>
                {(actionsQuery.data ?? []).map((act) => (
                  <th key={act.id} className="px-4 py-3 text-center">
                    {act.name}
                  </th>
                ))}
                <th className="px-4 py-3 text-right">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filteredResources.map((res) => (
                <tr key={res.id} className="hover:bg-surface/40 dark:hover:bg-white/5">
                  <td className="px-5 py-3">
                    <div className="font-semibold text-navy dark:text-white">{res.name}</div>
                    {res.description ? <div className="text-xs text-navy/50 dark:text-[#9FC3CC]">{res.description}</div> : null}
                  </td>
                  {(actionsQuery.data ?? []).map((act) => {
                    const checked = permLookup.has(`${activeRoleId}:${activeServiceId}:${res.id}:${act.id}`);
                    return (
                      <td key={act.id} className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMut.mutate({ resourceId: res.id, actionId: act.id })}
                          className="h-4 w-4 rounded border-border text-teal accent-teal cursor-pointer"
                          aria-label={`${res.name} ${act.name}`}
                        />
                      </td>
                    );
                  })}
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                      onClick={() => deleteResourceMut.mutate(res.id)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={Boolean(modalType)}
        onClose={() => setModalType(null)}
        title={`Tambah ${modalType ?? ""}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalType(null)}>Batal</Button>
            <Button disabled={!nameInput.trim()} loading={createRegistryMut.isPending} onClick={() => createRegistryMut.mutate()}>
              Simpan
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalType === "resource" ? (
            <div>
              <Label required>Service Induk</Label>
              <Select value={resServiceId || activeServiceId} onChange={(e) => setResServiceId(e.target.value)}>
                {(servicesQuery.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}
          <div>
            <Label required>Nama</Label>
            <Input value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="contoh: competition" />
          </div>
          <div>
            <Label>Deskripsi</Label>
            <Input value={descInput} onChange={(e) => setDescInput(e.target.value)} placeholder="Opsional" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
