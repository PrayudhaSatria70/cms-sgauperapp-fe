import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock, FolderKanban, ScrollText, Swords, Trophy } from "lucide-react";
import { services } from "@/services";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
import { formatCurrencyIDR } from "@/utils/date";

export function CakfestHomePage() {
  const { data } = useQuery({
    queryKey: ["cakfest-overview"],
    queryFn: async () => {
      const [categories, timelines, competitions, logs] = await Promise.all([
        services.cakfest.getCategories(),
        services.cakfest.getTimelines({ limit: 50 }),
        services.cakfest.getCompetitions({ limit: 50 }),
        services.cakfest.getSystemLogs({ limit: 5 }),
      ]);
      return {
        categories: categories.length,
        timelines: timelines.pagination.total,
        competitions: competitions.competitions,
        logsCount: logs.pagination.total,
      };
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cakfest Operational CMS"
        subtitle="Kelola festival Cakrawala: kategori, timeline, lomba head2head & judged, skor juri, serta audit trail."
        badge={<Badge tone="info">sga-superapp-cakfest</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/services/cakfest/categories">
          <Card className="transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">Kategori</span>
              <FolderKanban className="h-4 w-4 text-teal" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">{data?.categories ?? 0}</div>
          </Card>
        </Link>

        <Link to="/services/cakfest/timelines">
          <Card className="transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">Timeline Agenda</span>
              <Clock className="h-4 w-4 text-teal" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">{data?.timelines ?? 0}</div>
          </Card>
        </Link>

        <Link to="/services/cakfest/competitions">
          <Card className="transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">Kompetisi</span>
              <Swords className="h-4 w-4 text-teal" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">{data?.competitions.length ?? 0}</div>
          </Card>
        </Link>

        <Link to="/services/cakfest/system-logs">
          <Card className="transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">Audit Logs</span>
              <ScrollText className="h-4 w-4 text-teal" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">{data?.logsCount ?? 0}</div>
          </Card>
        </Link>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-navy dark:text-white">Kompetisi Aktif</h2>
          <Link to="/services/cakfest/competitions">
            <Button variant="secondary" size="sm">Lihat Semua Lomba</Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(data?.competitions ?? []).map((comp) => (
            <div
              key={comp.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface/65 p-4 dark:bg-[#081A21]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-navy dark:text-white">{comp.title}</h3>
                    <Badge tone={comp.scoringType === "head2head" ? "navy" : "info"}>
                      {comp.scoringType}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-navy/60 dark:text-[#9FC3CC]">
                    Hadiah {formatCurrencyIDR(comp.totalPrize)} · Kuota: {comp.currentQuota ?? 0}
                    {comp.maxQuota ? ` / ${comp.maxQuota}` : " (Tanpa batas)"}
                  </p>
                </div>
                <Trophy className="h-5 w-5 shrink-0 text-teal" />
              </div>

              <div className="flex justify-end">
                <Link to={`/services/cakfest/competitions/${comp.id}`}>
                  <Button size="sm">Kelola Operasional Lomba</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
