import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import {
  ChevronDown,
  LayoutGrid,
  LogOut,
  Menu,
  RotateCcw,
  Shield,
  Sparkles,
  UserCircle2,
  X,
  Check,
} from "lucide-react";
import { SERVICE_DEFINITIONS, type ServiceDefinition, type ServiceId } from "@/config/services";
import { useAuth } from "@/app/auth-context";
import { cn } from "@/utils/cn";
import { Badge, useToast } from "@/components/ui";

function resolveActiveService(pathname: string): ServiceDefinition | null {
  for (const svc of SERVICE_DEFINITIONS) {
    if (pathname.startsWith(svc.basePath)) return svc;
  }
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, demoAccounts, isAdmin, hasAccess, canAccessService, switchPersona, signOut, resetDemo } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [serviceMenuOpen, setServiceMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  const activeService = useMemo(() => resolveActiveService(pathname), [pathname]);

  const accessibleServices = useMemo(
    () => SERVICE_DEFINITIONS.filter((s) => canAccessService(s.abacKey)),
    [canAccessService],
  );

  // Close dropdowns on outside click / route change
  useEffect(() => {
    setMobileOpen(false);
    setServiceMenuOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
      if (switcherRef.current && !switcherRef.current.contains(target)) {
        setServiceMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
        setServiceMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!user) return null;

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const visibleMenus = activeService
    ? activeService.menus.filter((item) => {
        if (item.adminOnly) return isAdmin;
        if (!item.resource) return true;
        return hasAccess(activeService.abacKey, item.resource, item.action || "read");
      })
    : [];

  const handleSelectService = (svcId: ServiceId) => {
    const target = SERVICE_DEFINITIONS.find((s) => s.id === svcId);
    if (target) {
      setServiceMenuOpen(false);
      navigate(target.homePath);
    }
  };

  return (
    <div className="min-h-screen bg-surface lg:flex">
      {/* Sidebar Navigation (Sync-Cakrawala Navy Theme) */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[86vw] flex-col bg-navy text-white shadow-2xl transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:translate-x-0 lg:shadow-none",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link to="/catalog" className="flex items-center gap-3 group">
            <img src="/logo.svg" alt="SGA SuperApp" className="h-9 w-9 rounded-xl shadow-sm transition-transform group-hover:scale-105" />
            <div>
              <div className="font-display text-sm font-bold tracking-tight text-white">SGA SuperApp</div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-cyan/75">
                Unified CMS
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
            aria-label="Tutup navigasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Service Switcher inside Sidebar */}
        <div className="border-b border-white/10 p-3" ref={switcherRef}>
          <div className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
            Workspace Layanan
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setServiceMenuOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/8 px-3 py-2.5 text-left transition hover:bg-white/12 cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {activeService ? (
                  <activeService.icon className="h-4 w-4 shrink-0 text-cyan" />
                ) : (
                  <LayoutGrid className="h-4 w-4 shrink-0 text-cyan" />
                )}
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-white">
                    {activeService ? activeService.name : "Service Catalog"}
                  </div>
                  <div className="truncate text-[10px] text-white/55">
                    {activeService ? "Klik untuk ganti layanan" : "Semua layanan aktif"}
                  </div>
                </div>
              </div>
              <ChevronDown
                className={cn("h-4 w-4 shrink-0 text-white/60 transition-transform duration-200", serviceMenuOpen && "rotate-180")}
              />
            </button>

            {serviceMenuOpen ? (
              <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-white/15 bg-navy-deep p-1.5 shadow-2xl">
                <Link
                  to="/catalog"
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition",
                    pathname === "/catalog" ? "bg-teal text-white" : "text-white/80 hover:bg-white/10",
                  )}
                >
                  <LayoutGrid className="h-4 w-4 shrink-0" />
                  <span>Semua Layanan (Catalog)</span>
                </Link>
                <div className="my-1 border-t border-white/10" />
                {accessibleServices.map((svc) => {
                  const Icon = svc.icon;
                  const isCurrent = activeService?.id === svc.id;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => handleSelectService(svc.id)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition cursor-pointer",
                        isCurrent ? "bg-teal text-white" : "text-white/80 hover:bg-white/10",
                      )}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{svc.name}</span>
                      </span>
                      {isCurrent ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-5 overflow-y-auto p-3">
          {activeService ? (
            <div>
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                Menu {activeService.shortName}
              </div>
              <div className="space-y-1">
                {visibleMenus.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
                          isActive
                            ? "bg-teal text-white shadow-sm shadow-black/20"
                            : "text-white/75 hover:bg-white/10 hover:text-white",
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                Navigasi Utama
              </div>
              <div className="space-y-1">
                <NavLink
                  to="/catalog"
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                      isActive ? "bg-teal text-white shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white",
                    )
                  }
                >
                  <LayoutGrid className="h-4 w-4 shrink-0" />
                  <span>Service Catalog</span>
                </NavLink>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                      isActive ? "bg-teal text-white shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white",
                    )
                  }
                >
                  <UserCircle2 className="h-4 w-4 shrink-0" />
                  <span>My Profile & Access</span>
                </NavLink>
              </div>
            </div>
          )}

          {/* Quick Jump to other services */}
          <div>
            <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
              Akses Cepat Layanan
            </div>
            <div className="space-y-1">
              {accessibleServices.map((svc) => {
                const Icon = svc.icon;
                const active = activeService?.id === svc.id;
                return (
                  <Link
                    key={svc.id}
                    to={svc.homePath}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition",
                      active ? "bg-white/12 text-cyan" : "text-white/65 hover:bg-white/8 hover:text-white",
                    )}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{svc.name}</span>
                    </span>
                    {active ? <span className="h-1.5 w-1.5 rounded-full bg-cyan" /> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Sidebar Footer Status */}
        <div className="border-t border-white/10 bg-black/20 p-3">
          <div className="flex items-center justify-between rounded-xl bg-white/8 px-3 py-2">
            <div className="flex items-center gap-2 text-[11px] text-cyan">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="font-semibold">Contract Mock Mode</span>
            </div>
            <span className="rounded-md bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
              LOCAL
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area with Floating Glass Top Header */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* FLOATING GLASS TOP HEADER */}
        <div className="sticky top-3 z-30 px-3 pt-3 sm:px-6">
          <header className="flex h-14 items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/75 px-3 sm:px-4 shadow-[0_8px_30px_rgba(22,50,79,0.08)] backdrop-blur-xl transition-all">
            {/* Left: Mobile Trigger + Quick Floating Service Pills */}
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu navigasi"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-white/80 text-navy transition hover:bg-cyan/40 lg:hidden cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>

              <Link
                to="/catalog"
                className={cn(
                  "hidden sm:inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition",
                  pathname === "/catalog"
                    ? "bg-navy text-white shadow-xs"
                    : "text-navy/70 hover:bg-navy/5 hover:text-navy",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Catalog</span>
              </Link>

              <div className="hidden h-4 w-px bg-border sm:block" />

              {/* Floating Quick Service Switcher Pills */}
              <nav aria-label="Floating service navigation" className="hidden md:flex items-center gap-1">
                {accessibleServices.map((svc) => {
                  const Icon = svc.icon;
                  const isActive = activeService?.id === svc.id;
                  return (
                    <Link
                      key={svc.id}
                      to={svc.homePath}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all duration-150",
                        isActive
                          ? "bg-teal text-white shadow-xs shadow-teal/25"
                          : "text-navy/70 hover:bg-cyan/50 hover:text-navy",
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{svc.shortName}</span>
                    </Link>
                  );
                })}
              </nav>

              {/* Mobile Current Workspace Label */}
              <span className="truncate font-display text-sm font-bold text-navy md:hidden">
                {activeService ? activeService.name : "Service Catalog"}
              </span>
            </div>

            {/* Right: Mode Pill + Top-Right My Profile Dropdown */}
            <div className="flex shrink-0 items-center gap-2.5">
              <Badge tone="info" className="hidden xl:inline-flex bg-cyan/80 backdrop-blur-xs">
                Unintegrated Preview
              </Badge>

              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl border border-border/80 bg-white/85 py-1 pl-1.5 pr-2.5 transition hover:border-teal/40 hover:bg-white cursor-pointer",
                    profileOpen && "border-teal ring-2 ring-cyan",
                  )}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-navy to-teal font-display text-xs font-bold text-white shadow-xs">
                    {initials}
                  </div>
                  <div className="hidden text-left sm:block">
                    <div className="max-w-[140px] truncate text-xs font-bold leading-tight text-navy">
                      {user.name}
                    </div>
                    <div className="text-[10px] font-medium text-navy/55 uppercase tracking-wide">
                      {user.role}
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-navy/50 transition-transform duration-200",
                      profileOpen && "rotate-180 text-teal",
                    )}
                  />
                </button>

                {/* Top-Right Profile Dropdown */}
                {profileOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2 w-76 overflow-hidden rounded-2xl border border-border bg-white/95 p-2 shadow-2xl backdrop-blur-xl"
                  >
                    {/* User Identity Header */}
                    <div className="rounded-xl bg-surface/90 p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy to-teal font-display text-sm font-bold text-white">
                          {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold text-navy">{user.name}</div>
                          <div className="truncate text-xs text-navy/60">{user.email}</div>
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone={isAdmin ? "navy" : "info"}>
                          <Shield className="h-3 w-3" />
                          {isAdmin ? "Global Admin" : "Scoped User"}
                        </Badge>
                        <Badge tone="success">Active</Badge>
                      </div>
                    </div>

                    {/* Profile & Catalog Actions */}
                    <div className="mt-1.5 space-y-0.5">
                      <Link
                        to="/profile"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-navy transition hover:bg-surface"
                      >
                        <UserCircle2 className="h-4 w-4 text-teal" />
                        <span>My Profile & Permission Scope</span>
                      </Link>
                      <Link
                        to="/catalog"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-navy transition hover:bg-surface"
                      >
                        <LayoutGrid className="h-4 w-4 text-teal" />
                        <span>Service Catalog Hub</span>
                      </Link>
                    </div>

                    {/* Quick Persona Switcher for ABAC testing in Mock Mode */}
                    <div className="mt-2 border-t border-border pt-2">
                      <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-navy/45">
                        Uji Persona / ABAC (Mock)
                      </div>
                      <div className="max-h-40 space-y-0.5 overflow-y-auto">
                        {demoAccounts.map((acc) => {
                          const selected = acc.id === user.id;
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={async () => {
                                await switchPersona(acc.id);
                                toast.info(`Beralih ke akun ${acc.name}`, `Role: ${acc.role}`);
                                navigate("/catalog");
                              }}
                              className={cn(
                                "flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition cursor-pointer",
                                selected
                                  ? "bg-cyan/70 font-bold text-navy"
                                  : "text-navy/75 hover:bg-surface",
                              )}
                            >
                              <span className="truncate pr-2">{acc.name}</span>
                              <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-teal border border-border">
                                {acc.role}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Reset Demo & Sign Out */}
                    <div className="mt-2 space-y-1 border-t border-border pt-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await resetDemo();
                          toast.success("Data demo berhasil direset ke kondisi awal");
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-navy/75 transition hover:bg-surface hover:text-navy cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4 text-navy/55" />
                        <span>Reset Mock Database</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await signOut();
                          navigate("/login");
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-danger transition hover:bg-red-50 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </header>
        </div>

        {/* Main Workspace Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-5 sm:px-6 sm:py-6">
          {children}
        </main>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-navy/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
