import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, CheckCircle2, Clock, Info, Link2, XCircle } from "lucide-react";
import type { AccessStatus } from "@/contracts/auth";
import { services } from "@/services";
import { useAuth } from "@/app/auth-context";
import { usePreferences } from "@/app/preferences-context";
import { Badge, Card, Label, PageHeader, Select, useToast } from "@/components/ui";
import { cn } from "@/utils/cn";
import { formatDateTime } from "@/utils/date";

function statusTone(status: AccessStatus): "success" | "warning" | "danger" | "neutral" {
  if (status === "approved") return "success";
  if (status === "pending") return "warning";
  if (status === "rejected" || status === "revoked") return "danger";
  return "neutral";
}

export function AccessBindingPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { refreshSession } = useAuth();
  const { t } = usePreferences();

  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [noteInput, setNoteInput] = useState("");

  const rolesQuery = useQuery({ queryKey: ["auth-roles"], queryFn: () => services.auth.getRoles() });
  const servicesQuery = useQuery({ queryKey: ["auth-services"], queryFn: () => services.auth.getServices() });
  const bindingsQuery = useQuery({
    queryKey: ["auth-access-bindings"],
    queryFn: () => services.auth.getAccessBindings(),
  });

  const activeRoleId = selectedRoleId || rolesQuery.data?.[0]?.id || "";
  const activeRole = (rolesQuery.data ?? []).find((r) => r.id === activeRoleId);

  const bindingByService = useMemo(() => {
    const map = new Map<string, { status: AccessStatus; note: string | null; updatedAt: string; updatedBy: string | null }>();
    for (const b of bindingsQuery.data ?? []) {
      if (b.roleId !== activeRoleId) continue;
      map.set(b.serviceId, {
        status: b.status,
        note: b.note,
        updatedAt: b.updatedAt,
        updatedBy: b.updatedBy,
      });
    }
    return map;
  }, [bindingsQuery.data, activeRoleId]);

  const statusMut = useMutation({
    mutationFn: (vars: { serviceId: string; status: AccessStatus }) =>
      services.auth.setAccessBindingStatus({
        roleId: activeRoleId,
        serviceId: vars.serviceId,
        status: vars.status,
        note: noteInput.trim() || undefined,
      }),
    onSuccess: async (res) => {
      await qc.invalidateQueries({ queryKey: ["auth-access-bindings"] });
      await refreshSession();
      toast.success(`Binding ${res.serviceName} → ${t.accessStatus[res.status]}`);
      setNoteInput("");
    },
    onError: (err) => toast.error("Gagal memperbarui status binding", err.message),
  });

  const actionButtons: Array<{
    status: AccessStatus;
    label: string;
    icon: typeof CheckCircle2;
    activeClass: string;
  }> = [
    {
      status: "approved",
      label: t.auth.approve,
      icon: CheckCircle2,
      activeClass: "border-emerald-600 bg-emerald-600 text-white",
    },
    {
      status: "pending",
      label: t.auth.pending,
      icon: Clock,
      activeClass: "border-amber-500 bg-amber-500 text-white",
    },
    {
      status: "rejected",
      label: t.auth.rejected,
      icon: XCircle,
      activeClass: "border-red-500 bg-red-500 text-white",
    },
    {
      status: "revoked",
      label: t.auth.revoke,
      icon: Ban,
      activeClass: "border-navy bg-navy text-white dark:border-teal dark:bg-teal",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.auth.accessBindingTitle}
        subtitle={t.auth.accessBindingSubtitle}
        badge={<Badge tone="info">Internal Auth Registry</Badge>}
      />

      {/* Architecture Clarification Banner */}
      <Card className="border-teal/30 bg-cyan/45 dark:border-teal/40 dark:bg-[#0D3A47]/65">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-teal dark:text-[#7CD7E8]" />
          <div className="space-y-1">
            <h2 className="font-display text-sm font-bold text-navy dark:text-white">
              {t.auth.accessBindingNoticeTitle}
            </h2>
            <p className="text-xs leading-relaxed text-navy/80 dark:text-[#CBE3EA]">
              {t.auth.accessBindingNoticeBody}
            </p>
          </div>
        </div>
      </Card>

      {/* Role Selector & Optional Note */}
      <Card className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label>1. Pilih RBAC Role</Label>
          <Select value={activeRoleId} onChange={(e) => setSelectedRoleId(e.target.value)}>
            {(rolesQuery.data ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({t.accessStatus[r.status]})
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>2. Catatan Keputusan (Opsional)</Label>
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Catatan alasan Approve / Pending / Rejected / Revoke..."
            className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy placeholder:text-navy/40 outline-none focus:border-teal focus:ring-2 focus:ring-cyan dark:bg-[#0A1F27] dark:text-[#E6F4F7] dark:placeholder:text-white/35"
          />
        </div>
      </Card>

      {/* Service Binding List Only (Full-Width) */}
      <Card className="p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border bg-surface/70 px-5 py-3.5 dark:bg-[#091A21]">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-navy dark:text-white">
            <Link2 className="h-4 w-4 text-teal" />
            <span>Service Binding — {activeRole?.name ?? "Role"}</span>
          </div>
          {activeRole ? (
            <Badge tone={statusTone(activeRole.status)}>
              Role: {t.accessStatus[activeRole.status]}
            </Badge>
          ) : null}
        </div>

        <div className="divide-y divide-border/70">
          {(servicesQuery.data ?? []).map((svc) => {
            const info = bindingByService.get(svc.id);
            const currentStatus: AccessStatus = info?.status ?? "pending";
            return (
              <div
                key={svc.id}
                className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-navy dark:text-white">{svc.name}</span>
                    <Badge tone={statusTone(currentStatus)}>{t.accessStatus[currentStatus]}</Badge>
                  </div>
                  {svc.description ? (
                    <p className="text-xs text-navy/60 dark:text-[#9FC3CC]">{svc.description}</p>
                  ) : null}
                  {info?.note || info?.updatedAt ? (
                    <p className="text-[11px] text-navy/50 dark:text-[#84AAB5]">
                      {info.note ? `Catatan: ${info.note} · ` : ""}
                      {info.updatedBy ? `${info.updatedBy} · ` : ""}
                      {formatDateTime(info.updatedAt)}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-1.5 shrink-0">
                  {actionButtons.map((btn) => {
                    const Icon = btn.icon;
                    const isActive = currentStatus === btn.status;
                    return (
                      <button
                        key={btn.status}
                        type="button"
                        disabled={statusMut.isPending}
                        onClick={() => statusMut.mutate({ serviceId: svc.id, status: btn.status })}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer",
                          isActive
                            ? btn.activeClass
                            : "border-border bg-surface text-navy/75 hover:border-teal/40 hover:text-navy dark:bg-[#081A21] dark:text-[#CBE3EA] dark:hover:text-white",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{btn.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
