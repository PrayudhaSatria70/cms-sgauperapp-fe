import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { KeyRound, Link2, Lock, Users } from "lucide-react";
import { services } from "@/services";
import { usePreferences } from "@/app/preferences-context";
import { Badge, Button, Card, PageHeader } from "@/components/ui";

export function AuthHomePage() {
  const { t } = usePreferences();

  const { data } = useQuery({
    queryKey: ["auth-overview"],
    queryFn: async () => {
      const [users, roles, svcs, perms] = await Promise.all([
        services.auth.getUsers(1, 1),
        services.auth.getRoles(),
        services.auth.getServices(),
        services.auth.getRolePermissions(),
      ]);
      return {
        totalUsers: users.pagination.totalUsers,
        totalRoles: roles.length,
        totalServices: svcs.length,
        totalPermissions: perms.length,
      };
    },
  });

  const cards = [
    {
      label: t.menus.accounts,
      value: data?.totalUsers ?? 0,
      icon: Users,
      to: "/services/superapp-auth/accounts",
      hint: "System Role & Divisions",
    },
    {
      label: t.menus.accessBinding,
      value: data?.totalServices ?? 0,
      icon: Link2,
      to: "/services/superapp-auth/access-binding",
      hint: "Approve / Pending / Rejected / Revoke",
    },
    {
      label: t.menus.roles,
      value: data?.totalRoles ?? 0,
      icon: KeyRound,
      to: "/services/superapp-auth/roles",
      hint: "Role, System Role, Deskripsi & Status",
    },
    {
      label: t.menus.registryPermissions,
      value: data?.totalPermissions ?? 0,
      icon: Lock,
      to: "/services/superapp-auth/permissions",
      hint: "Service · Resource · Action",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.services["superapp-auth"].name}
        subtitle={t.services["superapp-auth"].description}
        badge={<Badge tone="navy">Admin Only</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} to={c.to}>
              <Card className="transition hover:-translate-y-0.5 hover:border-teal/40 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-navy/55 dark:text-[#9FC3CC]">
                    {c.label}
                  </span>
                  <Icon className="h-4 w-4 text-teal" />
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-navy dark:text-white">{c.value}</div>
                <div className="mt-1 text-xs text-navy/60 dark:text-[#9FC3CC]">{c.hint}</div>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-base font-bold text-navy dark:text-white">{t.menus.accessBinding}</h2>
          <p className="mt-1 text-xs text-navy/65 dark:text-[#9FC3CC]">
            {t.auth.accessBindingSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/services/superapp-auth/access-binding">
            <Button icon={<Link2 className="h-4 w-4" />}>{t.menus.accessBinding}</Button>
          </Link>
          <Link to="/services/superapp-auth/permissions">
            <Button variant="secondary" icon={<Lock className="h-4 w-4" />}>
              {t.menus.registryPermissions}
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
