import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { KeyRound, Lock, ShieldCheck, Users } from "lucide-react";
import { services } from "@/services";
import { Badge, Button, Card, PageHeader } from "@/components/ui";

export function AuthHomePage() {
  const { data } = useQuery({
    queryKey: ["auth-overview"],
    queryFn: async () => {
      const [users, roles, svcs, perms] = await Promise.all([
        services.auth.getUsers(1, 100),
        services.auth.getRoles(),
        services.auth.getServices(),
        services.auth.getRolePermissions(),
      ]);
      return {
        totalUsers: users.pagination.totalUsers,
        bannedUsers: users.users.filter((u) => u.banned).length,
        totalRoles: roles.length,
        totalServices: svcs.length,
        totalPermissions: perms.length,
      };
    },
  });

  const cards = [
    { label: "Total Akun", value: data?.totalUsers ?? 0, icon: Users, to: "/services/superapp-auth/accounts", hint: `${data?.bannedUsers ?? 0} ditangguhkan` },
    { label: "Role Sistem", value: data?.totalRoles ?? 0, icon: KeyRound, to: "/services/superapp-auth/roles", hint: "Mapping user_role" },
    { label: "Microservices", value: data?.totalServices ?? 0, icon: ShieldCheck, to: "/services/superapp-auth/permissions", hint: "Terdaftar di RBAC" },
    { label: "Aturan Izin", value: data?.totalPermissions ?? 0, icon: Lock, to: "/services/superapp-auth/permissions", hint: "Role × Resource × Action" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auth & RBAC Management"
        subtitle="Kontrol akses terpusat untuk Better Auth accounts, user roles, dan permission matrix lintas microservice."
        badge={<Badge tone="navy">Admin Only</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} to={c.to}>
              <Card className="transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-navy/55">{c.label}</span>
                  <Icon className="h-4 w-4 text-teal" />
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-navy">{c.value}</div>
                <div className="mt-1 text-xs text-navy/60">{c.hint}</div>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-base font-bold text-navy">Kelola Matriks Izin ABAC</h2>
          <p className="mt-1 text-xs text-navy/65">
            Perubahan pada matriks Role-Permission langsung memperbarui payload <code className="rounded bg-surface px-1 py-0.5">X-Services-Access</code>.
          </p>
        </div>
        <Link to="/services/superapp-auth/permissions">
          <Button>Buka Matrix Permissions</Button>
        </Link>
      </Card>
    </div>
  );
}
