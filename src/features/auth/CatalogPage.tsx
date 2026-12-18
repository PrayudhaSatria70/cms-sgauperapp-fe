import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Lock, Sparkles } from "lucide-react";
import { SERVICE_DEFINITIONS } from "@/config/services";
import { useAuth } from "@/app/auth-context";
import { services } from "@/services";
import { Badge, Button, Card } from "@/components/ui";
import { cn } from "@/utils/cn";

export function CatalogPage() {
  const { user, isAdmin, canAccessService } = useAuth();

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
        "superapp-auth": `${users.pagination.totalUsers} Akun`,
        "sga-profile": `${sgaMembers.pagination.total} Anggota`,
        "ukm-profile": `${ukmProfiles.pagination.total} UKM`,
        cakfest: `${competitions.pagination.total} Lomba`,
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
              <Sparkles className="h-3.5 w-3.5" />
              SGA SuperApp Control Plane
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Hai, {user?.name}.
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-cyan/90">
              Pilih workspace layanan yang ingin dikelola. Hak akses setiap modul otomatis menyesuaikan
              role dan peta izin <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">X-Services-Access</code> Anda.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/profile">
              <Button variant="secondary" className="border-white/25 bg-white/15 text-white hover:bg-white/25">
                Lihat Izin Saya
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Service Grid */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-navy">Katalog Layanan CMS</h2>
            <p className="text-xs text-navy/60">4 layanan inti terintegrasi dalam kontrak gateway-api</p>
          </div>
          <Badge tone={isAdmin ? "navy" : "info"}>
            Role: {user?.role}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {SERVICE_DEFINITIONS.map((svc) => {
            const Icon = svc.icon;
            const allowed = canAccessService(svc.abacKey);
            const statText = statsQuery.data?.[svc.id] ?? "Memuat...";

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
                        Terkunci
                      </Badge>
                    )}
                  </div>

                  <h3 className="mt-4 font-display text-lg font-bold text-navy">{svc.name}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-navy/65">{svc.description}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border pt-3.5">
                  <span className="text-[11px] font-semibold text-navy/50">
                    {svc.menus.length} menu modul
                  </span>
                  {allowed ? (
                    <Link to={svc.homePath}>
                      <Button size="sm" variant="primary">
                        Buka Layanan
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  ) : (
                    <Button size="sm" variant="secondary" disabled>
                      Tanpa Izin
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
