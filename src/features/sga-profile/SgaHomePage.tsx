import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, CalendarDays, Layers, Target, UserCheck } from "lucide-react";
import { services } from "@/services";
import { Card, PageHeader } from "@/components/ui";

export function SgaHomePage() {
  const { data } = useQuery({
    queryKey: ["sga-overview"],
    queryFn: async () => {
      const [missions, divisions, roles, members, events] = await Promise.all([
        services.sgaProfile.getMissions({ limit: 1 }),
        services.sgaProfile.getDivisions({ limit: 1 }),
        services.sgaProfile.getRoles({ limit: 1 }),
        services.sgaProfile.getMembers({ limit: 1 }),
        services.sgaProfile.getEvents({ limit: 100 }),
      ]);
      return {
        missions: missions.pagination.total,
        divisions: divisions.pagination.total,
        roles: roles.pagination.total,
        members: members.pagination.total,
        events: events.pagination.total,
        ongoingEvents: events.events.filter((e) => e.status === "ongoing").length,
      };
    },
  });

  const stats = [
    { label: "Misi SGA", value: data?.missions ?? 0, icon: Target, to: "/services/sga-profile/missions" },
    { label: "Divisi", value: data?.divisions ?? 0, icon: Briefcase, to: "/services/sga-profile/divisions" },
    { label: "Jabatan", value: data?.roles ?? 0, icon: Layers, to: "/services/sga-profile/roles" },
    { label: "Anggota Kabinet", value: data?.members ?? 0, icon: UserCheck, to: "/services/sga-profile/members" },
    { label: "Agenda Event", value: data?.events ?? 0, icon: CalendarDays, to: "/services/sga-profile/events" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="SGA Profile Workspace"
        subtitle="Kelola profil organisasi Student Government Association (skema snake_case sesuai apps/sga-profile)."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Link key={s.label} to={s.to}>
              <Card className="transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">{s.label}</span>
                  <Icon className="h-4 w-4 text-teal" />
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">{s.value}</div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
