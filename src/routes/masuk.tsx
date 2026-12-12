import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PasswordInput } from "@/components/PasswordInput";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Loader2, Mail, ShieldCheck, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/useAuth";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { useBrandingUrl } from "@/lib/branding";

export const Route = createFileRoute("/masuk")({
  head: () => ({
    meta: [
      { title: "Masuk — Laporan Kegiatan Trainer K3 PT IWIP" },
      {
        name: "description",
        content: "Masuk ke sistem laporan kegiatan Trainer K3 PT IWIP.",
      },
      { property: "og:title", content: "Masuk — Laporan Kegiatan Trainer K3 PT IWIP" },
      { property: "og:description", content: "Halaman masuk trainer, admin, dan supervisor." },
    ],
  }),
  component: Masuk,
});

function GoogleIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function BrandLogo({ logoUrl, size = "md" }: { logoUrl: string | null; size?: "sm" | "md" }) {
  const dim = size === "sm" ? "size-10" : "size-11";
  if (logoUrl) {
    return (
      <div
        className={`grid ${dim} shrink-0 place-items-center overflow-hidden rounded-xl bg-white/95 p-1.5 shadow-sm ring-1 ring-white/40 transition-transform duration-300 hover:scale-105`}
      >
        <img
          src={logoUrl}
          alt="Logo Perusahaan"
          className="h-full w-full object-contain"
        />
      </div>
    );
  }
  return (
    <div
      className={`grid ${dim} shrink-0 place-items-center rounded-xl bg-white/15 text-sm font-bold tracking-wide text-white ring-1 ring-white/25 backdrop-blur-sm`}
    >
      IW
    </div>
  );
}

function Masuk() {
  const navigate = useNavigate();
  const { session, loading } = useSession();
  const logoUrl = useBrandingUrl("logo");

  const [mode, setMode] = useState<"masuk" | "daftar">("masuk");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [nama, setNama] = useState("");
  const [busy, setBusy] = useState(false);
  const [pesanError, setPesanError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && session) navigate({ to: "/dashboard", replace: true });
  }, [session, loading, navigate]);

  // Sinkronkan favicon tab browser dengan logo yang diatur di sistem
  useEffect(() => {
    if (!logoUrl) return;
    let iconLink = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!iconLink) {
      iconLink = document.createElement("link");
      iconLink.rel = "icon";
      document.head.appendChild(iconLink);
    }
    iconLink.href = logoUrl;

    document
      .querySelectorAll<HTMLLinkElement>(
        "link[rel='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']",
      )
      .forEach((el) => {
        el.href = logoUrl;
      });
  }, [logoUrl]);

  function terjemahkan(err: unknown, daftar: boolean): string {
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (msg.includes("invalid login credentials")) return "Email atau kata sandi salah.";
    if (msg.includes("banned")) return "Akun Anda dinonaktifkan. Hubungi Admin.";
    if (msg.includes("email not confirmed"))
      return "Email belum aktif. Hubungi admin untuk mengaktifkan akun.";
    if (msg.includes("already registered") || msg.includes("already exists"))
      return "Email sudah terdaftar. Silakan login menggunakan akun tersebut.";
    if (msg.includes("password should be") || msg.includes("weak"))
      return "Kata sandi terlalu lemah. Gunakan minimal 6 karakter.";
    if (msg.includes("invalid") && msg.includes("email")) return "Format email tidak valid.";
    if (msg.includes("rate limit")) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
    if (msg.includes("fetch") || msg.includes("network"))
      return "Tidak dapat terhubung ke server. Periksa koneksi internet.";
    return daftar ? "Registrasi gagal. Silakan coba lagi." : "Gagal masuk. Silakan coba lagi.";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPesanError(null);
    const emailBersih = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailBersih)) {
      setPesanError("Format email tidak valid.");
      return;
    }
    if (!password) {
      setPesanError("Kata sandi wajib diisi.");
      return;
    }
    if (mode === "daftar") {
      if (!nama.trim()) return setPesanError("Nama wajib diisi.");
      if (password.length < 6) return setPesanError("Kata sandi minimal 6 karakter.");
      if (password !== konfirmasi) return setPesanError("Konfirmasi kata sandi tidak sama.");
    }
    setBusy(true);
    try {
      if (mode === "masuk") {
        const { error } = await supabase.auth.signInWithPassword({
          email: emailBersih,
          password,
        });
        if (error) throw error;
        navigate({ to: "/dashboard", replace: true });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: emailBersih,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { nama_lengkap: nama.trim() },
          },
        });
        if (error) throw error;
        if (data.user && (data.user.identities?.length ?? 0) === 0) {
          throw new Error("already registered");
        }
        let sesi = data.session;
        if (!sesi) {
          const r = await supabase.auth.signInWithPassword({ email: emailBersih, password });
          if (r.error) throw r.error;
          sesi = r.data.session;
        }
        toast.success("Akun berhasil dibuat.");
        navigate({ to: "/dashboard", replace: true });
      }
    } catch (err) {
      setPesanError(terjemahkan(err, mode === "daftar"));
    } finally {
      setBusy(false);
    }
  }

  async function masukGoogle() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Gagal masuk dengan Google.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/dashboard", replace: true });
  }

  function switchMode(next: "masuk" | "daftar") {
    setMode(next);
    setPesanError(null);
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F8FAFC] lg:flex-row">
      <style>{`
        @keyframes iwipFadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes iwipFieldIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes iwipFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        .animate-iwip-fade-up {
          animation: iwipFadeUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .animate-iwip-fade-up-delay {
          animation: iwipFadeUp 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both;
        }
        .animate-iwip-field {
          animation: iwipFieldIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .animate-iwip-float {
          animation: iwipFloat 6s ease-in-out infinite;
        }
      `}</style>

      {/* MOBILE HEADER MELENGKUNG */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#004999] via-[#0069C0] to-[#0089DF] px-6 pt-8 pb-16 text-white lg:hidden">
        <div className="relative z-10 flex items-center gap-3 animate-iwip-fade-up">
          <BrandLogo logoUrl={logoUrl} size="sm" />
          <div>
            <p className="text-sm font-semibold leading-tight">Laporan Kegiatan Trainer K3</p>
            <p className="text-[11px] font-medium tracking-wider text-sky-100 uppercase">
              PT IWIP • HRD K3
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-5 flex justify-center animate-iwip-fade-up-delay">
          <img
            src="/k3-training-report.png"
            alt="Ilustrasi Training dan Laporan K3"
            className="animate-iwip-float h-44 w-auto object-contain drop-shadow-xl"
          />
        </div>

        {/* Lengkungan Bawah Mobile */}
        <svg
          className="pointer-events-none absolute right-0 -bottom-px left-0 h-10 w-full text-[#F8FAFC]"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M0,32 C360,120 1080,0 1440,80 L1440,120 L0,120 Z"
          />
        </svg>
      </div>

      {/* PANEL KIRI DESKTOP DENGAN LENGKUNGAN ORGANIK */}
      <div className="relative hidden w-[50%] flex-col justify-between overflow-hidden bg-[#F8FAFC] p-10 text-white lg:flex xl:p-14">
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 800 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="iwipWaveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#072852" />
              <stop offset="50%" stopColor="#0055A8" />
              <stop offset="100%" stopColor="#0082D6" />
            </linearGradient>
          </defs>
          <path
            fill="url(#iwipWaveGrad)"
            d="M0,0 L650,0 C790,260 550,480 680,740 C745,870 710,950 640,1000 L0,1000 Z"
          />
        </svg>

        {/* Aksen Dot Halus */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "radial-gradient(circle, #ffffff 1.2px, transparent 1.2px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Brand Header Kiri */}
        <div className="relative z-10 flex items-center gap-3.5 animate-iwip-fade-up">
          <BrandLogo logoUrl={logoUrl} size="md" />
          <div>
            <p className="text-sm font-semibold leading-tight text-white">
              Laporan Kegiatan Trainer K3
            </p>
            <p className="text-xs font-medium tracking-wider text-sky-200 uppercase">
              PT IWIP • HRD K3
            </p>
          </div>
        </div>

        {/* Ilustrasi Training & Laporan K3 + Headline */}
        <div className="relative z-10 my-auto max-w-lg space-y-5 pr-12 animate-iwip-fade-up-delay">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-medium text-sky-100 ring-1 ring-white/20 backdrop-blur-sm">
            <ShieldCheck className="size-3.5 text-emerald-300" />
            Portal Pelaporan Kegiatan Training HR K3
          </div>

          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Pelaporan Training &amp; Kegiatan K3 Lebih Terukur
          </h2>

          <p className="max-w-md text-sm leading-relaxed text-sky-100/85">
            Catat aktivitas pengajaran harian, pantau progres materi keselamatan kerja, dan
            kelola laporan kinerja trainer secara terpusat.
          </p>

          <div className="pt-2">
            <img
              src="/k3-training-report.png"
              alt="Ilustrasi Training dan Laporan K3"
              className="animate-iwip-float w-full max-w-[380px] object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,0.28)]"
            />
          </div>
        </div>

        {/* Footer Kiri */}
        <div className="relative z-10 space-y-0.5">
          <p className="text-xs text-sky-100/75">
            © {new Date().getFullYear()} PT IWIP • Sistem Laporan Kegiatan Trainer K3
          </p>
          <p className="text-[11px] text-sky-100/50">
            Developed &amp; Designed by Sukarno M. Nur
          </p>
        </div>
      </div>

      {/* PANEL KANAN — FORM MASUK / DAFTAR */}
      <div className="relative flex flex-1 flex-col justify-center px-4 py-6 sm:px-8 lg:py-10">
        <div className="mx-auto w-full max-w-[430px] animate-iwip-fade-up-delay">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/5 transition-shadow duration-300 hover:shadow-2xl hover:shadow-slate-900/[0.06] sm:p-8">
            {/* Tab Switcher dengan Sliding Pill */}
            <div className="relative mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-sm transition-transform duration-300 ease-out ${
                  mode === "daftar" ? "translate-x-full" : "translate-x-0"
                }`}
              />
              <button
                type="button"
                onClick={() => switchMode("masuk")}
                className={`relative z-10 rounded-lg py-2 text-sm font-medium transition-colors duration-200 ${
                  mode === "masuk" ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => switchMode("daftar")}
                className={`relative z-10 rounded-lg py-2 text-sm font-medium transition-colors duration-200 ${
                  mode === "daftar" ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Daftar
              </button>
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {mode === "masuk" ? "Selamat Datang" : "Buat Akun Baru"}
              </h1>
              <p className="text-sm text-slate-500">
                Gunakan email kantor Anda agar otomatis tertaut ke data trainer.
              </p>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "daftar" && (
                <div className="space-y-1.5 animate-iwip-field">
                  <Label htmlFor="nama">Nama lengkap</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="nama"
                      className="h-11 rounded-xl pl-9 transition-all duration-200"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      required
                      placeholder="Nama sesuai data trainer"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    className="h-11 rounded-xl pl-9 transition-all duration-200"
                    placeholder="nama@perusahaan.co.id"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Kata sandi</Label>
                  {mode === "masuk" && (
                    <Link
                      to="/lupa-password"
                      className="text-xs font-medium text-[#0069C0] underline-offset-4 transition-colors hover:text-[#004999] hover:underline"
                    >
                      Lupa password?
                    </Link>
                  )}
                </div>
                <PasswordInput
                  id="password"
                  className="h-11 rounded-xl transition-all duration-200"
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={mode === "masuk" ? "current-password" : "new-password"}
                />
              </div>

              {mode === "daftar" && (
                <div className="space-y-1.5 animate-iwip-field">
                  <Label htmlFor="konfirmasi">Konfirmasi kata sandi</Label>
                  <PasswordInput
                    id="konfirmasi"
                    className="h-11 rounded-xl transition-all duration-200"
                    placeholder="Ulangi kata sandi"
                    value={konfirmasi}
                    onChange={(e) => setKonfirmasi(e.target.value)}
                    required
                    autoComplete="new-password"
                  />
                </div>
              )}

              {pesanError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive animate-iwip-field"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <div className="flex-1">
                    <p>{pesanError}</p>
                    {mode === "daftar" && pesanError.startsWith("Email sudah terdaftar") && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="mt-2 h-8 border-destructive/30 bg-white text-slate-900"
                        onClick={() => switchMode("masuk")}
                      >
                        Login Sekarang
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="h-11 w-full rounded-full bg-[#0069C0] font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#0057A3] hover:shadow-md active:scale-[0.99]"
                disabled={busy}
              >
                {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                {busy ? "Memproses…" : mode === "masuk" ? "Masuk" : "Daftar Akun"}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-medium tracking-wider text-slate-400 uppercase">
                atau
              </span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-11 w-full gap-2.5 rounded-full font-medium transition-all duration-200 hover:bg-slate-50 active:scale-[0.99]"
              onClick={masukGoogle}
              disabled={busy}
            >
              <GoogleIcon />
              Lanjutkan dengan Google
            </Button>

            <p className="mt-6 text-center text-sm text-slate-500">
              {mode === "masuk" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
              <button
                type="button"
                className="font-semibold text-[#0069C0] underline-offset-4 hover:underline"
                onClick={() => switchMode(mode === "masuk" ? "daftar" : "masuk")}
              >
                {mode === "masuk" ? "Daftar" : "Masuk"}
              </button>
            </p>
          </div>

          <p className="mt-4 text-center text-xs text-slate-500">
            Akun baru terdaftar sebagai Trainer. Peran Admin/Supervisor ditetapkan oleh pengelola
            sistem.
          </p>
        </div>
      </div>
    </div>
  );
}
