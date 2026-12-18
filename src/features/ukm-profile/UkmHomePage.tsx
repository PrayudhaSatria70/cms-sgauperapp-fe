import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { FolderKanban, GraduationCap, ArrowRight } from "lucide-react";
import { services } from "@/services";
import { Badge, Button, Card, PageHeader } from "@/components/ui";

export function UkmHomePage() {
  const { data } = useQuery({
    queryKey: ["ukm-overview"],
    queryFn: async () => {
      const [categories, profiles] = await Promise.all([
        services.ukmProfile.getCategories(),
        services.ukmProfile.getProfiles({ limit: 50 }),
      ]);
      return {
        categoriesCount: categories.length,
        profiles: profiles.profiles,
        totalMembers: profiles.profiles.reduce((sum, p) => sum + p.membersCount, 0),
      };
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="UKM Profile Workspace"
        subtitle="Kelola kategori organisasi, profil Unit Kegiatan Mahasiswa, program kerja, pengurus, dan dokumentasi."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link to="/services/ukm-profile/categories">
          <Card className="transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">Kategori UKM</span>
              <FolderKanban className="h-4 w-4 text-teal" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">{data?.categoriesCount ?? 0}</div>
          </Card>
        </Link>

        <Link to="/services/ukm-profile/profiles">
          <Card className="transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">Profil UKM Terdaftar</span>
              <GraduationCap className="h-4 w-4 text-teal" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">{data?.profiles.length ?? 0}</div>
          </Card>
        </Link>

        <Card>
          <div className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">Total Anggota Tercatat</div>
          <div className="mt-2 font-display text-3xl font-bold text-teal dark:text-[#7CD7E8]">{data?.totalMembers ?? 0}</div>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-navy dark:text-white">Daftar UKM Aktif</h2>
          <Link to="/services/ukm-profile/profiles">
            <Button variant="secondary" size="sm">Kelola Semua UKM</Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(data?.profiles ?? []).map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface/60 p-3.5 dark:bg-[#081A21]"
            >
              <div className="flex items-center gap-3 min-w-0">
                {p.logoUrl ? (
                  <img src={p.logoUrl} alt={p.name} className="h-11 w-11 shrink-0 rounded-xl object-cover border border-border" />
                ) : null}
                <div className="min-w-0">
                  <div className="truncate font-semibold text-navy dark:text-white">{p.name}</div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <Badge tone="info">{p.organizationCategory?.name ?? "UKM"}</Badge>
                    <span className="text-xs text-navy/60 dark:text-[#9FC3CC]">{p.membersCount} anggota</span>
                  </div>
                </div>
              </div>
              <Link to={`/services/ukm-profile/profiles/${p.id}`}>
                <Button size="sm" variant="ghost">
                  Workspace <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
