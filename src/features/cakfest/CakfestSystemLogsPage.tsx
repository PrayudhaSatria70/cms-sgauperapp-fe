import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { services } from "@/services";
import { Badge, DataTable, PageHeader, type Column } from "@/components/ui";
import type { CakfestSystemLog } from "@/contracts/cakfest";
import { formatDateTime } from "@/utils/date";

export function CakfestSystemLogsPage() {
  const [page, setPage] = useState(1);
  const [actorFilter, setActorFilter] = useState("");

  const query = useQuery({
    queryKey: ["cakfest-logs", page, actorFilter],
    queryFn: () => services.cakfest.getSystemLogs({ page, limit: 15, actorUserId: actorFilter || undefined }),
  });

  const columns: Column<CakfestSystemLog>[] = [
    {
      key: "time",
      header: "Timestamp",
      render: (r) => <span className="text-xs font-medium text-navy/65 dark:text-[#9FC3CC]">{formatDateTime(r.createdAt)}</span>,
    },
    {
      key: "detail",
      header: "Aktivitas Sistem (Append-Only)",
      render: (r) => (
        <div className="flex items-center gap-2 font-medium text-navy dark:text-white">
          <ScrollText className="h-3.5 w-3.5 shrink-0 text-teal" />
          <span>{r.eventDetail}</span>
        </div>
      ),
    },
    {
      key: "actor",
      header: "Actor User ID",
      render: (r) => <Badge tone="neutral">{r.actorUserId}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cakfest System Logs"
        subtitle="Audit trail append-only dari mutasi pertandingan dan penilaian juri."
        badge={<Badge tone="navy">Read-Only</Badge>}
      />

      <DataTable
        columns={columns}
        data={query.data?.logs ?? []}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        search={{
          value: actorFilter,
          placeholder: "Filter berdasarkan Actor User ID...",
          onChange: (v) => {
            setActorFilter(v);
            setPage(1);
          },
        }}
        pagination={query.data ? { ...query.data.pagination, onPageChange: setPage } : undefined}
      />
    </div>
  );
}
