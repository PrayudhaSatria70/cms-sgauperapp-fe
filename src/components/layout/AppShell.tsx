import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import {
  ChevronDown,
  Globe,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Sun,
  UserCircle2,
  X,
  Check,
} from "lucide-react";
import { SERVICE_DEFINITIONS, VISIBLE_SERVICE_DEFINITIONS, type ServiceDefinition, type ServiceId } from "@/config/services";
import { useAuth } from "@/app/auth-context";
import { usePreferences } from "@/app/preferences-context";
import { cn } from "@/utils/cn";
import { Badge, useToast } from "@/components/ui";
import { SgaLogo } from "@/components/brand/SgaLogo";

function resolveActiveService(pathname: string): ServiceDefinition | null {
  for (const svc of SERVICE_DEFINITIONS) {
    if (pathname.startsWith(svc.basePath)) return svc;
  }
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, demoAccounts, isAdmin, hasAccess, canAccessService, switchPersona, signOut, resetDemo } = useAuth();
  const { locale, toggleLocale, theme, toggleTheme, t, format } = usePreferences();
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
    () => VISIBLE_SERVICE_DEFINITIONS.filter((s) => canAccessService(s.abacKey)),
    [canAccessService],
  );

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
    const target = VISIBLE_SERVICE_DEFINITIONS.find((s) => s.id === svcId);
    if (target) {
      setServiceMenuOpen(false);
      navigate(target.homePath);
    }
  };

  return (
    <div className="min-h-screen bg-surface lg:flex">
      {/* Sidebar Navigation */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[86vw] flex-col bg-gradient-to-b from-navy-deep via-navy to-[#00596E] text-white shadow-2xl transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:translate-x-0 lg:shadow-none",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Brand Header */}
        <div className="flex h-20 items-center justify-between border-b border-white/12 px-4">
          <Link to="/catalog" className="flex items-center gap-2.5 group">
            <SgaLogo variant="full" className="h-12 w-auto transition-transform group-hover:scale-[1.03]" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 1. Shortcut & Akses Cepat Layanan — DI ATAS Menu Navigasi Utama */}
        <div className="border-b border-white/12 p-3 space-y-3" ref={switcherRef}>
          <div>
            <div className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-white/50">
              {t.nav.workspaceLabel}
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setServiceMenuOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-left transition hover:bg-white/15 cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {activeService ? (
                    <activeService.icon className="h-4 w-4 shrink-0 text-gold" />
                  ) : (
                    <LayoutGrid className="h-4 w-4 shrink-0 text-gold" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-white">
                      {activeService ? t.services[activeService.id].name : t.nav.catalog}
                    </div>
                    <div className="truncate text-[10px] text-white/60">
                      {activeService ? t.nav.clickSwitchService : t.nav.allActiveServices}
                    </div>
                  </div>
                </div>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-white/65 transition-transform duration-200",
                    serviceMenuOpen && "rotate-180",
                  )}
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
                    <span>{t.nav.allServicesCatalog}</span>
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
                          <span className="truncate">{t.services[svc.id].name}</span>
                        </span>
                        {isCurrent ? <Check className="h-3.5 w-3.5 shrink-0 text-gold" /> : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {/* Akses Cepat Layanan (Shortcuts) */}
          <div>
            <div className="mb-1 px-1 text-[10px] font-semibold uppercase tracking-wider text-white/50">
              {t.nav.quickAccess}
            </div>
            <div className="space-y-0.5">
              <Link
                to="/catalog"
                className={cn(
                  "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                  pathname === "/catalog"
                    ? "bg-white/15 text-gold font-semibold"
                    : "text-white/75 hover:bg-white/10 hover:text-white",
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.nav.catalog}</span>
                </span>
                {pathname === "/catalog" ? <span className="h-1.5 w-1.5 rounded-full bg-gold" /> : null}
              </Link>
              {accessibleServices.map((svc) => {
                const Icon = svc.icon;
                const active = activeService?.id === svc.id;
                return (
                  <Link
                    key={svc.id}
                    to={svc.homePath}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                      active ? "bg-white/15 text-gold font-semibold" : "text-white/70 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{t.services[svc.id].name}</span>
                    </span>
                    {active ? <span className="h-1.5 w-1.5 rounded-full bg-gold" /> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* 2. Menu Navigasi Utama & Settings di Bawahnya */}
        <nav className="flex-1 space-y-4 overflow-y-auto p-3">
          {activeService ? (
            <div>
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                {format(t.nav.serviceMenu, { name: t.services[activeService.id].shortName })}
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
                          "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150",
                          isActive
                            ? "bg-teal text-white shadow-sm shadow-black/20 ring-1 ring-white/15"
                            : "text-white/75 hover:bg-white/10 hover:text-white",
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-gold" : "text-white/70")} />
                          <span className="truncate">{t.menus[item.labelKey]}</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                {t.nav.mainNavigation}
              </div>
              <div className="space-y-1">
                <NavLink
                  to="/catalog"
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                      isActive ? "bg-teal text-white shadow-sm ring-1 ring-white/15" : "text-white/75 hover:bg-white/10 hover:text-white",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <LayoutGrid className={cn("h-4 w-4 shrink-0", isActive ? "text-gold" : "text-white/70")} />
                      <span>{t.nav.catalog}</span>
                    </>
                  )}
                </NavLink>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                      isActive ? "bg-teal text-white shadow-sm ring-1 ring-white/15" : "text-white/75 hover:bg-white/10 hover:text-white",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <UserCircle2 className={cn("h-4 w-4 shrink-0", isActive ? "text-gold" : "text-white/70")} />
                      <span>{t.nav.myProfileAccess}</span>
                    </>
                  )}
                </NavLink>
              </div>
            </div>
          )}

          {/* 3. Settings Menu Button — DI BAWAH Menu Navigasi Utama */}
          <div className="border-t border-white/12 pt-3">
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                  isActive
                    ? "bg-teal text-white shadow-sm ring-1 ring-white/15"
                    : "text-white/80 hover:bg-white/10 hover:text-white",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Settings className={cn("h-4 w-4 shrink-0", isActive ? "text-gold" : "text-white/70")} />
                  <span>{t.nav.settings}</span>
                </>
              )}
            </NavLink>
          </div>
        </nav>

        {/* Sidebar Footer Status */}
        <div className="border-t border-white/12 bg-black/20 p-3">
          <div className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2">
            <div className="flex items-center gap-2 text-[11px] text-cyan dark:text-[#7CD7E8]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" />
              <span className="font-semibold">{t.common.contractMockMode}</span>
            </div>
            <span className="rounded-md bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
              {t.common.localBadge}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area with Sticky Pill-Shaped Floating Glass Top Header */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* FLOATING PILL GLASS TOP HEADER */}
        <div className="sticky top-3 z-30 px-3 pt-3 sm:px-6">
          <header className="flex h-15 items-center justify-between gap-2 rounded-full border border-white/20 bg-navy/85 px-3 sm:px-5 text-white shadow-[0_12px_32px_rgba(0,67,84,0.28)] backdrop-blur-xl transition-all supports-[backdrop-filter]:bg-[#004D5E]/80 dark:border-white/15 dark:bg-[#00313E]/82">
            {/* Left: Mobile Trigger + Full SGA|Cakrawala Logo (sama dengan sidebar) */}
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 lg:hidden cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>

              <Link to="/catalog" className="flex items-center shrink-0 transition-opacity hover:opacity-90">
                <SgaLogo variant="full" className="h-10 sm:h-11 w-auto" />
              </Link>
            </div>

            {/* Center: Floating Navigation Links */}
            <nav aria-label="Floating top navigation" className="hidden xl:flex items-center gap-1">
              <Link
                to="/catalog"
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-semibold transition-all duration-150",
                  pathname === "/catalog"
                    ? "text-gold"
                    : "text-white/90 hover:bg-white/10 hover:text-white",
                )}
              >
                {t.nav.catalog}
              </Link>
              {accessibleServices.map((svc) => {
                const isActive = activeService?.id === svc.id;
                return (
                  <Link
                    key={svc.id}
                    to={svc.homePath}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-sm font-semibold transition-all duration-150",
                      isActive
                        ? "text-gold"
                        : "text-white/90 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    {t.services[svc.id].name}
                  </Link>
                );
              })}
            </nav>

            {/* Right: Globe Language Toggle + Dark Mode Toggle + My Profile Dropdown */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {/* Globe Language Toggle (ID / EN) */}
              <button
                type="button"
                onClick={toggleLocale}
                title={t.nav.switchLanguage}
                aria-label={t.nav.switchLanguage}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-2.5 text-xs font-bold text-white transition hover:bg-white/22 cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5 text-gold" />
                <span className="uppercase">{locale}</span>
              </button>

              {/* Dark Mode Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === "dark" ? t.nav.switchToLight : t.nav.switchToDark}
                aria-label={theme === "dark" ? t.nav.switchToLight : t.nav.switchToDark}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white transition hover:bg-white/22 cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-gold" />
                ) : (
                  <Moon className="h-4 w-4 text-white" />
                )}
              </button>

              {/* Top-Right My Profile Dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                  className={cn(
                    "flex items-center gap-2 rounded-full border border-white/25 bg-white/12 py-1 pl-1 pr-2.5 text-white transition hover:bg-white/22 cursor-pointer",
                    profileOpen && "border-gold/70 bg-white/20 ring-2 ring-gold/30",
                  )}
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-teal font-display text-xs font-bold text-white ring-1 ring-white/30">
                    {initials}
                  </div>
                  <div className="hidden text-left sm:block">
                    <div className="max-w-[125px] truncate text-xs font-bold leading-tight text-white">
                      {user.name}
                    </div>
                    <div className="text-[10px] font-medium uppercase tracking-wide text-gold">
                      {user.role}
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-white/75 transition-transform duration-200",
                      profileOpen && "rotate-180 text-gold",
                    )}
                  />
                </button>

                {profileOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2.5 w-80 overflow-hidden rounded-2xl border border-border bg-white/95 p-2 text-navy shadow-2xl backdrop-blur-xl dark:bg-[#0D232B]/95 dark:text-[#E6F4F7]"
                  >
                    {/* User Identity Header */}
                    <div className="rounded-xl bg-surface p-3 dark:bg-[#081A21]">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-navy to-teal font-display text-sm font-bold text-white">
                          {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold text-navy dark:text-white">{user.name}</div>
                          <div className="truncate text-xs text-navy/60 dark:text-[#9FC3CC]">{user.email}</div>
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone={isAdmin ? "navy" : "info"}>
                          <Shield className="h-3 w-3" />
                          {isAdmin ? t.nav.globalAdmin : t.nav.scopedUser} ({user.role})
                        </Badge>
                        <Badge tone="neutral">{user.division}</Badge>
                      </div>
                    </div>

                    {/* Profile, Settings & Catalog Actions */}
                    <div className="mt-1.5 space-y-0.5">
                      <Link
                        to="/profile"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-navy transition hover:bg-surface dark:text-[#E6F4F7] dark:hover:bg-white/10"
                      >
                        <UserCircle2 className="h-4 w-4 text-teal" />
                        <span>{t.nav.myProfileAccess}</span>
                      </Link>
                      <Link
                        to="/settings"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-navy transition hover:bg-surface dark:text-[#E6F4F7] dark:hover:bg-white/10"
                      >
                        <Settings className="h-4 w-4 text-teal" />
                        <span>{t.nav.settings}</span>
                      </Link>
                      <Link
                        to="/catalog"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-navy transition hover:bg-surface dark:text-[#E6F4F7] dark:hover:bg-white/10"
                      >
                        <LayoutGrid className="h-4 w-4 text-teal" />
                        <span>{t.nav.catalog}</span>
                      </Link>
                    </div>

                    {/* Quick Persona Switcher for ABAC testing in Mock Mode */}
                    <div className="mt-2 border-t border-border pt-2">
                      <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-navy/45 dark:text-[#84AAB5]">
                        {t.nav.testPersona}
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
                                toast.info(`${acc.name}`, `${acc.role} · ${acc.division}`);
                                navigate("/catalog");
                              }}
                              className={cn(
                                "flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition cursor-pointer",
                                selected
                                  ? "bg-cyan/80 font-bold text-navy dark:bg-[#0D3A47] dark:text-white"
                                  : "text-navy/75 hover:bg-surface dark:text-[#CBE3EA] dark:hover:bg-white/10",
                              )}
                            >
                              <span className="truncate pr-2">{acc.name}</span>
                              <span className="shrink-0 rounded-md border border-border bg-white px-1.5 py-0.5 text-[10px] font-semibold text-teal dark:bg-[#081A21] dark:text-[#7CD7E8]">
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
                          toast.success(t.settings.resetSuccess);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-navy/75 transition hover:bg-surface hover:text-navy dark:text-[#CBE3EA] dark:hover:bg-white/10 cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4 text-navy/55 dark:text-[#84AAB5]" />
                        <span>{t.nav.resetMockDb}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await signOut();
                          navigate("/login");
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-danger transition hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{t.nav.signOut}</span>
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
          className="fixed inset-0 z-40 bg-navy/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
