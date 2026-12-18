import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Lock, Sparkles } from "lucide-react";
import { SERVICE_DEFINITIONS } from "@/config/services";
import { useAuth } from "@/app/auth-context";
import { usePreferences } from "@/app/preferences-context";
import { services } from "@/services";
import { Badge, Button, Card } from "@/components/ui";
import { cn } from "@/utils/cn";

export function CatalogPage() {
  const { user, isAdmin, canAccessService } = useAuth();
  const { t, format } = usePreferences();

  const statsQuery = useQuery({
    queryKey: ["catalog-stats"],
    queryFn: async () => {
      const [users, sgaMembers, ukmProfiles, competitions] = await Promise.all([
        services.auth.getUsers(1, 1),
        services.sgaProfile.getMembers({ limit: 1 }),
        services.ukmProfile.getProfiles({ limit: 1 }),
        services.cakfest.getCompetitions({ limit: 1 }),
      ]);
      return {
        "superapp-auth": `${users.pagination.totalUsers} Accounts`,
        "sga-profile": `${sgaMembers.pagination.total} Members`,
        "ukm-profile": `${ukmProfiles.pagination.total} UKM`,
        cakfest: `${competitions.pagination.total} Events`,
      } as Record<string, string>;
    },
  });

  return (
    <div className="space-y-6">
      {/* Welcome Banner (#004354 -> #00718b Brand Gradient) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-deep via-navy to-teal p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-cyan/20 blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-cyan backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              {t.catalog.badge}
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {format(t.catalog.greeting, { name: user?.name ?? "" })}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-cyan/90">{t.catalog.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/profile">
              <Button variant="secondary" className="border-white/25 bg-white/15 text-white hover:bg-white/25">
                {t.catalog.viewMyPermissions}
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Service Grid */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-navy dark:text-white">{t.catalog.heading}</h2>
            <p className="text-xs text-navy/60 dark:text-[#9FC3CC]">{t.catalog.subheading}</p>
          </div>
          <Badge tone={isAdmin ? "navy" : user?.role === "service account" ? "info" : "neutral"}>
            {user?.role} · {user?.division}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {SERVICE_DEFINITIONS.map((svc) => {
            const Icon = svc.icon;
            const allowed = canAccessService(svc.abacKey);
            const statText = statsQuery.data?.[svc.id] ?? t.common.loading;
            const svcText = t.services[svc.id];

            return (
              <Card
                key={svc.id}
                className={cn(
                  "flex flex-col justify-between transition-all duration-200",
                  allowed
                    ? "hover:-translate-y-0.5 hover:border-teal/45 hover:shadow-md"
                    : "opacity-65 bg-surface/70",
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-sm"
                      style={{ backgroundColor: svc.accentColor }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {allowed ? (
                      <Badge tone="success">{statText}</Badge>
                    ) : (
                      <Badge tone="neutral">
                        <Lock className="h-3 w-3" />
                        {t.catalog.locked}
                      </Badge>
                    )}
                  </div>

                  <h3 className="mt-4 font-display text-lg font-bold text-navy dark:text-white">{svcText.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-navy/65 dark:text-[#9FC3CC]">
                    {svcText.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5">
                  <span className="text-[11px] font-semibold text-navy/50 dark:text-[#9FC3CC]">
                    {format(t.catalog.menuCount, { count: svc.menus.length })}
                  </span>
                  {allowed ? (
                    <Link to={svc.homePath}>
                      <Button size="sm" variant="primary">
                        {t.catalog.openService}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  ) : (
                    <Button size="sm" variant="secondary" disabled>
                      {t.catalog.noPermission}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
