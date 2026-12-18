import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/app/auth-context";
import { AppShell } from "@/components/layout/AppShell";
import { Button, EmptyState } from "@/components/ui";
import { Link } from "react-router";

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface text-navy">
        <Loader2 className="h-8 w-8 animate-spin text-teal" />
        <p className="text-sm font-medium text-navy/70">Memuat workspace CMS...</p>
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

  const allowed = adminOnly
    ? isAdmin
    : resource
      ? hasAccess(abacKey, resource, action)
      : canAccessService(abacKey);

  if (!allowed) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6 text-danger" />}
        title="Akses Ditolak (403 Forbidden)"
        hint="Akun Anda tidak memiliki izin ABAC/role untuk membuka modul ini. Gunakan menu Profil di pojok kanan atas untuk mencoba persona lain."
        action={
          <Link to="/catalog">
            <Button variant="primary">Kembali ke Service Catalog</Button>
          </Link>
        }
      />
    );
  }

  return <>{children}</>;
}
