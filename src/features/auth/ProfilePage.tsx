import { ShieldCheck, KeyRound, User } from "lucide-react";
import { useAuth } from "@/app/auth-context";
import { usePreferences } from "@/app/preferences-context";
import { Badge, Card, PageHeader } from "@/components/ui";
import { formatDateTime } from "@/utils/date";

export function ProfilePage() {
  const { user, session, isAdmin } = useAuth();
  const { t } = usePreferences();

  if (!user || !session) return null;

  const accessEntries = Object.entries(session.session.servicesAccess || {});

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.nav.myProfileAccess}
        subtitle="Detail identitas Better Auth, Account Role, Divisi, dan payload header X-Services-Access."
        badge={<Badge tone={isAdmin ? "navy" : "info"}>{user.role}</Badge>}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-white">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-navy dark:text-white">{user.name}</h2>
              <p className="text-xs text-navy/60 dark:text-[#9FC3CC]">{user.email}</p>
            </div>
          </div>

          <dl className="space-y-2.5 border-t border-border pt-4 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-navy/55 dark:text-[#9FC3CC]">System Role</dt>
              <dd className="font-semibold text-navy dark:text-white">{user.role}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-navy/55 dark:text-[#9FC3CC]">Division</dt>
              <dd className="font-semibold text-navy dark:text-white">{user.division}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-navy/55 dark:text-[#9FC3CC]">X-User-Id</dt>
              <dd className="font-mono text-navy dark:text-white">{user.id}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-navy/55 dark:text-[#9FC3CC]">X-User-Role</dt>
              <dd className="font-semibold text-teal dark:text-[#7CD7E8]">{user.role}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="font-semibold text-navy/55 dark:text-[#9FC3CC]">Session Expires</dt>
              <dd className="text-navy dark:text-white">{formatDateTime(session.session.expiresAt)}</dd>
            </div>
          </dl>
        </Card>

        <Card className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal" />
              <h2 className="font-display text-base font-bold text-navy dark:text-white">
                X-Services-Access (ABAC Map)
              </h2>
            </div>
            <Badge tone="info">{accessEntries.length} service aktif</Badge>
          </div>

          {accessEntries.length === 0 ? (
            <p className="text-sm text-navy/60 dark:text-[#9FC3CC]">
              Belum ada resource permission yang ditetapkan pada role akun ini.
            </p>
          ) : (
            <div className="space-y-3">
              {accessEntries.map(([serviceName, resources]) => (
                <div
                  key={serviceName}
                  className="rounded-xl border border-border bg-surface/60 p-3.5 dark:bg-[#081A21]"
                >
                  <div className="mb-2 flex items-center gap-2 font-display text-sm font-bold text-navy dark:text-white">
                    <KeyRound className="h-4 w-4 text-teal" />
                    {serviceName}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {Object.entries(resources).map(([resName, actions]) => (
                      <div
                        key={resName}
                        className="flex items-center justify-between rounded-lg border border-border/70 bg-white px-3 py-2 dark:bg-[#0D232B]"
                      >
                        <span className="text-xs font-semibold text-navy dark:text-white">{resName}</span>
                        <div className="flex flex-wrap gap-1">
                          {actions.map((act) => (
                            <span
                              key={act}
                              className="rounded bg-cyan px-1.5 py-0.5 text-[10px] font-bold text-teal uppercase dark:bg-[#0E3F4D] dark:text-[#7CD7E8]"
                            >
                              {act}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
