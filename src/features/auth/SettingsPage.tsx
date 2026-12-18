import { Globe, Moon, RotateCcw, Server, Sliders, Sun } from "lucide-react";
import { ENV } from "@/config/env";
import { useAuth } from "@/app/auth-context";
import { usePreferences } from "@/app/preferences-context";
import { Badge, Button, Card, Label, PageHeader, useToast } from "@/components/ui";
import { cn } from "@/utils/cn";

export function SettingsPage() {
  const { locale, setLocale, theme, setTheme, density, setDensity, t } = usePreferences();
  const { user, resetDemo } = useAuth();
  const toast = useToast();

  return (
    <div className="space-y-6">
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Appearance & Language Settings */}
        <Card className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan text-teal dark:bg-[#0D3A47] dark:text-[#7CD7E8]">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-navy dark:text-white">
                {t.settings.appearanceTitle}
              </h2>
              <p className="text-xs text-navy/60 dark:text-[#9FC3CC]">{t.settings.appearanceDesc}</p>
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-4">
            {/* Language Option */}
            <div>
              <Label>{t.settings.languageLabel}</Label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setLocale("id")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer",
                    locale === "id"
                      ? "border-teal bg-teal text-white shadow-xs"
                      : "border-border bg-surface text-navy hover:border-teal/40 dark:bg-[#081A21] dark:text-[#E6F4F7]",
                  )}
                >
                  <Globe className="h-4 w-4" />
                  Bahasa Indonesia (ID)
                </button>
                <button
                  type="button"
                  onClick={() => setLocale("en")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer",
                    locale === "en"
                      ? "border-teal bg-teal text-white shadow-xs"
                      : "border-border bg-surface text-navy hover:border-teal/40 dark:bg-[#081A21] dark:text-[#E6F4F7]",
                  )}
                >
                  <Globe className="h-4 w-4" />
                  English (EN)
                </button>
              </div>
            </div>

            {/* Theme Option */}
            <div>
              <Label>{t.settings.themeLabel}</Label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer",
                    theme === "light"
                      ? "border-teal bg-teal text-white shadow-xs"
                      : "border-border bg-surface text-navy hover:border-teal/40 dark:bg-[#081A21] dark:text-[#E6F4F7]",
                  )}
                >
                  <Sun className="h-4 w-4" />
                  {t.settings.lightMode}
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer",
                    theme === "dark"
                      ? "border-teal bg-teal text-white shadow-xs"
                      : "border-border bg-surface text-navy hover:border-teal/40 dark:bg-[#081A21] dark:text-[#E6F4F7]",
                  )}
                >
                  <Moon className="h-4 w-4" />
                  {t.settings.darkMode}
                </button>
              </div>
            </div>

            {/* Density Option */}
            <div>
              <Label>{t.settings.densityLabel}</Label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDensity("comfortable")}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer",
                    density === "comfortable"
                      ? "border-teal bg-teal text-white shadow-xs"
                      : "border-border bg-surface text-navy hover:border-teal/40 dark:bg-[#081A21] dark:text-[#E6F4F7]",
                  )}
                >
                  {t.settings.comfortable}
                </button>
                <button
                  type="button"
                  onClick={() => setDensity("compact")}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer",
                    density === "compact"
                      ? "border-teal bg-teal text-white shadow-xs"
                      : "border-border bg-surface text-navy hover:border-teal/40 dark:bg-[#081A21] dark:text-[#E6F4F7]",
                  )}
                >
                  {t.settings.compact}
                </button>
              </div>
            </div>
          </div>
        </Card>

        {/* Backend Connection & Local Mock Tools */}
        <div className="space-y-5">
          <Card className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan text-teal dark:bg-[#0D3A47] dark:text-[#7CD7E8]">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-navy dark:text-white">
                  {t.settings.connectionTitle}
                </h2>
                <p className="text-xs text-navy/60 dark:text-[#9FC3CC]">{t.settings.connectionDesc}</p>
              </div>
            </div>

            <dl className="space-y-2.5 border-t border-border pt-4 text-xs">
              <div className="flex items-center justify-between">
                <dt className="font-semibold text-navy/60 dark:text-[#9FC3CC]">{t.settings.dataModeLabel}</dt>
                <dd>
                  <Badge tone="info">{ENV.DATA_MODE.toUpperCase()}</Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="font-semibold text-navy/60 dark:text-[#9FC3CC]">{t.settings.gatewayUrlLabel}</dt>
                <dd className="font-mono text-navy dark:text-white">{ENV.API_BASE_URL}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="font-semibold text-navy/60 dark:text-[#9FC3CC]">Active Account</dt>
                <dd className="font-semibold text-navy dark:text-white">
                  {user?.name} ({user?.role} · {user?.division})
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-navy dark:text-white">
                {t.settings.mockToolsTitle}
              </h2>
              <p className="mt-1 text-xs text-navy/60 dark:text-[#9FC3CC]">{t.settings.mockToolsDesc}</p>
            </div>
            <Button
              variant="secondary"
              icon={<RotateCcw className="h-4 w-4" />}
              onClick={async () => {
                await resetDemo();
                toast.success(t.settings.resetSuccess);
              }}
            >
              {t.settings.resetBtn}
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
