import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useSearchParams } from "react-router";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { signInFormSchema } from "@/contracts/auth";
import { useAuth } from "@/app/auth-context";
import { Badge, Button, FieldError, Input, Label, useToast } from "@/components/ui";
import type { z } from "zod";

type LoginValues = z.infer<typeof signInFormSchema>;

const DEMO_PRESETS = [
  { label: "Super Admin", email: "admin@sga-cakrawala.org", password: "Password123!", tag: "Full Access" },
  { label: "Editor SGA", email: "sga.editor@sga-cakrawala.org", password: "Password123!", tag: "SGA Profile" },
  { label: "Koordinator UKM", email: "ukm.coord@sga-cakrawala.org", password: "Password123!", tag: "UKM Profile" },
  { label: "Panitia Cakfest", email: "cakfest@sga-cakrawala.org", password: "Password123!", tag: "Cakfest" },
];

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(signInFormSchema),
    defaultValues: {
      email: "admin@sga-cakrawala.org",
      password: "Password123!",
    },
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    try {
      const res = await signIn(values.email, values.password);
      toast.success(`Selamat datang, ${res.user.name}`);
      const redirect = searchParams.get("redirect");
      navigate(redirect && redirect.startsWith("/") ? redirect : "/catalog", { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Gagal masuk ke CMS.");
    }
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[46%_54%]">
      {/* Left Hero Column (Sync-Cakrawala Navy/Teal Gradient) */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-navy-deep via-navy to-teal p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-cyan/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-teal/35 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <img src="/logo.svg" alt="SGA SuperApp" className="h-11 w-11 rounded-2xl shadow-lg" />
          <div>
            <div className="font-display text-lg font-bold tracking-tight">SGA SuperApp CMS</div>
            <div className="text-xs text-cyan/80">Universitas Cakrawala · Operations Portal</div>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-5">
          <Badge tone="info" className="border-white/20 bg-white/10 text-cyan">
            <Sparkles className="h-3.5 w-3.5" />
            Contract-Ready Unintegrated Mode
          </Badge>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight">
            Satu Control Plane untuk Seluruh Ekosistem SGA.
          </h1>
          <p className="text-sm leading-relaxed text-cyan/85">
            Kelola akun & matriks izin ABAC, profil kabinet SGA, direktori Unit Kegiatan Mahasiswa,
            hingga operasional turnamen & penilaian juri Cakfest dalam satu antarmuka terpadu.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5 backdrop-blur-sm">
            <div className="font-bold text-cyan">4 Microservices</div>
            <div className="mt-1 text-white/75">Auth, SGA Profile, UKM Profile, Cakfest</div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/8 p-3.5 backdrop-blur-sm">
            <div className="font-bold text-cyan">ABAC + WebP Ready</div>
            <div className="mt-1 text-white/75">Kompatibel dengan Gateway & R2 Workers</div>
          </div>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img src="/logo.svg" alt="SGA SuperApp" className="h-10 w-10 rounded-xl" />
            <div>
              <div className="font-display text-base font-bold text-navy">SGA SuperApp CMS</div>
              <div className="text-xs text-navy/60">Cakrawala Control Plane</div>
            </div>
          </div>

          <h2 className="font-display text-2xl font-bold tracking-tight text-navy">Masuk ke Dashboard CMS</h2>
          <p className="mt-1.5 text-sm text-navy/60">
            Gunakan kredensial institusi Anda atau pilih akun demo untuk mencoba alur lintas role.
          </p>

          {serverError ? (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {serverError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email" required>
                Email
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/40" />
                <Input
                  id="email"
                  type="email"
                  placeholder="nama@sga-cakrawala.org"
                  className="pl-9"
                  {...register("email")}
                />
              </div>
              <FieldError message={errors.email?.message} />
            </div>

            <div>
              <Label htmlFor="password" required>
                Password
              </Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/40" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan password"
                  className="pl-9 pr-10"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-navy/45 hover:text-navy cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <FieldError message={errors.password?.message} />
            </div>

            <Button type="submit" size="lg" className="w-full" loading={isSubmitting} icon={<ShieldCheck className="h-4 w-4" />}>
              Sign In
            </Button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="mt-8 rounded-2xl border border-border bg-surface/80 p-4">
            <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-navy/60">
              Akun Demo Tersedia (Password: Password123!)
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.email}
                  type="button"
                  onClick={() => {
                    setValue("email", preset.email);
                    setValue("password", preset.password);
                  }}
                  className="flex flex-col rounded-xl border border-border bg-white px-3 py-2 text-left transition hover:border-teal hover:bg-cyan/25 cursor-pointer"
                >
                  <span className="text-xs font-bold text-navy">{preset.label}</span>
                  <span className="text-[11px] font-medium text-teal">{preset.tag}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
