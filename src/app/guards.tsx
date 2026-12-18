import type { ReactNode } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/app/auth-context";
import { usePreferences } from "@/app/preferences-context";
import { AppShell } from "@/components/layout/AppShell";
import { Button, EmptyState } from "@/components/ui";

export function RequireAuth() {
  const { user, loading } = useAuth();
  const { t } = usePreferences();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface text-navy dark:text-white">
        <Loader2 className="h-8 w-8 animate-spin text-teal" />
        <p className="text-sm font-medium text-navy/70 dark:text-[#9FC3CC]">{t.common.loading}</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export function RequireGuest() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Loader2 className="h-8 w-8 animate-spin text-teal" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/catalog" replace />;
  }

  return <Outlet />;
}

export function AccessGate({
  abacKey,
  resource,
  action = "read",
  adminOnly = false,
  children,
}: {
  abacKey: string | null;
  resource?: string;
  action?: string;
  adminOnly?: boolean;
  children: ReactNode;
}) {
  const { isAdmin, hasAccess, canAccessService } = useAuth();
  const { t } = usePreferences();

  const allowed = adminOnly
    ? isAdmin
    : resource
      ? hasAccess(abacKey, resource, action)
      : canAccessService(abacKey);

  if (!allowed) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6 text-danger" />}
        title={t.common.forbiddenTitle}
        hint={t.common.forbiddenHint}
        action={
          <Link to="/catalog">
            <Button variant="primary">{t.common.backToCatalog}</Button>
          </Link>
        }
      />
    );
  }

  return <>{children}</>;
}
