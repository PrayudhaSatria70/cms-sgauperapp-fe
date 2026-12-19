import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Globe, MonitorSmartphone, ShieldAlert, Trash2, Users } from "lucide-react";
import { SYSTEM_ROLES, type ActiveSessionEntity } from "@/contracts/auth";
import { services } from "@/services";
import { usePreferences } from "@/app/preferences-context";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  PageHeader,
  Select,
  useToast,
  type Column,
} from "@/components/ui";
import { formatDateTime } from "@/utils/date";

function maskToken(token: string): string {
  if (token.length <= 12) return `${token.slice(0, 4)}••••`;
  return `${token.slice(0, 8)}••••${token.slice(-4)}`;
}

function summarizeDevice(ua: string | null): string {
  if (!ua) return "Unknown Device";
  if (ua.includes("iPhone")) return "iPhone · Safari";
  if (ua.includes("Android")) return "Android · Mobile Browser";
  if (ua.includes("Cloudflare-Worker")) return "Cloudflare Worker Client";
  if (ua.includes("SGA-Service-Bot")) return "SGA Service Bot";
  const os = ua.includes("Windows")
    ? "Windows"
    : ua.includes("Macintosh")
      ? "macOS"
      : ua.includes("Linux")
        ? "Linux"
        : "Browser";
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("Chrome/")
      ? "Chrome"
      : ua.includes("Firefox/")
        ? "Firefox"
        : ua.includes("Safari/")
          ? "Safari"
          : "Client";
  return `${os} · ${browser}`;
}

export function SessionsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { t } = usePreferences();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<ActiveSessionEntity | null>(null);
  const [revokeAllTarget, setRevokeAllTarget] = useState<ActiveSessionEntity | null>(null);

  const sessionsQuery = useQuery({
    queryKey: ["auth-sessions", search, roleFilter],
    queryFn: () => services.auth.getSessions(search || undefined, roleFilter || undefined),
  });

  const allSessionsQuery = useQuery({
    queryKey: ["auth-sessions", "", ""],
    queryFn: () => services.auth.getSessions(),
  });

  const revokeMut = useMutation({
    mutationFn: (token: string) => services.auth.revokeSession(token),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth-sessions"] });
      toast.success("Sesi berhasil dicabut");
      setRevokeTarget(null);
    },
    onError: (err) => {
      toast.error("Gagal mencabut sesi", err.message);
      setRevokeTarget(null);
    },
  });

  const revokeAllMut = useMutation({
    mutationFn: (userId: string) => services.auth.revokeAllUserSessions(userId),
    onSuccess: (count) => {
      qc.invalidateQueries({ queryKey: ["auth-sessions"] });
      toast.success(
        count > 0
          ? `${count} sesi pengguna berhasil dicabut`
          : "Tidak ada sesi lain yang dapat dicabut (sesi aktif saat ini dipertahankan)",
      );
      setRevokeAllTarget(null);
    },
    onError: (err) => {
      toast.error("Gagal mencabut seluruh sesi", err.message);
      setRevokeAllTarget(null);
    },
  });

  const kpis = useMemo(() => {
    const list = allSessionsQuery.data ?? [];
    const uniqueUsers = new Set(list.map((s) => s.userId)).size;
    const privilegedCount = list.filter(
      (s) => s.userRole === "admin" || s.userRole === "service account",
    ).length;
    const expiringSoon = list.filter(
      (s) => new Date(s.expiresAt).getTime() - Date.now() < 24 * 60 * 60 * 1000,
    ).length;
    return {
      total: list.length,
      uniqueUsers,
      privilegedCount,
      expiringSoon,
    };
  }, [allSessionsQuery.data]);

  const columns: Column<ActiveSessionEntity>[] = [
    {
      key: "user",
      header: "Account",
      render: (row) => (
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-navy dark:text-white">{row.userName}</span>
            {row.isCurrent ? <Badge tone="success">{t.auth.currentSession}</Badge> : null}
          </div>
          <div className="text-xs text-navy/60 dark:text-[#9FC3CC]">{row.userEmail}</div>
          {row.userRole ? (
            <div className="pt-0.5">
              <Badge
                tone={
                  row.userRole === "admin"
                    ? "danger"
                    : row.userRole === "service account"
                      ? "info"
                      : "neutral"
                }
              >
                {row.userRole}
              </Badge>
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: "token",
      header: "Token",
      render: (row) => (
        <span className="font-mono text-xs text-navy/80 dark:text-[#CBE3EA]">
          {maskToken(row.token)}
        </span>
      ),
    },
    {
      key: "device",
      header: "Device / User Agent",
      render: (row) => (
        <div className="max-w-xs">
          <div className="text-xs font-semibold text-navy dark:text-white">
            {summarizeDevice(row.userAgent)}
          </div>
          <div
            className="truncate text-[11px] text-navy/55 dark:text-[#9FC3CC]"
            title={row.userAgent ?? undefined}
          >
            {row.userAgent || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "location",
      header: "IP & Location",
      render: (row) => (
        <div>
          <div className="font-mono text-xs text-navy dark:text-white">{row.ipAddress || "—"}</div>
          <div className="text-[11px] text-navy/55 dark:text-[#9FC3CC]">
            {[row.city, row.country].filter(Boolean).join(", ") || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "timestamps",
      header: "Created / Expires",
      render: (row) => (
        <div className="text-[11px] text-navy/70 dark:text-[#9FC3CC]">
          <div>
            <span className="font-semibold text-navy/85 dark:text-white">In:</span>{" "}
            {formatDateTime(row.createdAt)}
          </div>
          <div>
            <span className="font-semibold text-navy/85 dark:text-white">Exp:</span>{" "}
            {formatDateTime(row.expiresAt)}
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.auth.sessionsTitle}
        subtitle={t.auth.sessionsSubtitle}
        badge={<Badge tone="navy">Admin Only</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">
              Active Sessions
            </span>
            <MonitorSmartphone className="h-4 w-4 text-teal" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">
            {kpis.total}
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">
              Unique Accounts
            </span>
            <Users className="h-4 w-4 text-teal" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">
            {kpis.uniqueUsers}
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">
              Admin & Service
            </span>
            <Globe className="h-4 w-4 text-teal" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">
            {kpis.privilegedCount}
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">
              Expiring &lt; 24h
            </span>
            <ShieldAlert className="h-4 w-4 text-warning" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">
            {kpis.expiringSoon}
          </div>
        </Card>
      </div>

      <DataTable
        columns={columns}
        data={sessionsQuery.data ?? []}
        rowKey={(r) => r.id}
        loading={sessionsQuery.isLoading}
        search={{
          value: search,
          placeholder: t.auth.searchSessions,
          onChange: setSearch,
        }}
        filters={
          <Select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-48"
          >
            <option value="">{t.auth.allSystemRoles}</option>
            {SYSTEM_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </Select>
        }
        actions={(row) => (
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={row.isCurrent}
              title={row.isCurrent ? t.auth.currentSession : t.auth.revokeSession}
              icon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
              onClick={() => setRevokeTarget(row)}
            >
              Revoke
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRevokeAllTarget(row)}
            >
              {t.auth.revokeAllSessions}
            </Button>
          </>
        )}
      />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => revokeTarget && revokeMut.mutate(revokeTarget.token)}
        loading={revokeMut.isPending}
        title="Cabut Sesi Ini?"
        description={`Sesi milik "${revokeTarget?.userName}" (${revokeTarget?.ipAddress ?? "unknown IP"}) akan segera dihentikan.`}
      />

      <ConfirmDialog
        open={Boolean(revokeAllTarget)}
        onClose={() => setRevokeAllTarget(null)}
        onConfirm={() => revokeAllTarget && revokeAllMut.mutate(revokeAllTarget.userId)}
        loading={revokeAllMut.isPending}
        title="Cabut Seluruh Sesi Pengguna?"
        description={`Semua sesi aktif milik "${revokeAllTarget?.userName}" akan dicabut (kecuali sesi yang sedang Anda gunakan).`}
      />
    </div>
  );
}
