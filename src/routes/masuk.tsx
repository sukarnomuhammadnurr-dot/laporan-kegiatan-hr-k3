import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PasswordInput } from "@/components/PasswordInput";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/useAuth";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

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

function Masuk() {
  const navigate = useNavigate();
  const { session, loading } = useSession();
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
        // Email yang sudah terdaftar dikembalikan tanpa identitas.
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
    <div className="relative flex min-h-screen bg-background">
      {/* Panel Kiri — Branding & Ringkasan Sistem (Desktop) */}
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#072142] via-[#0B3B75] to-[#0069C0] p-10 text-white lg:flex xl:p-14">
        {/* Aksen Cahaya Halus */}
        <div className="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-blue-300/15 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Header Brand */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/15 text-sm font-bold tracking-wide text-white ring-1 ring-white/25 backdrop-blur-sm">
            IW
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight text-white">
              Laporan Kegiatan Trainer K3
            </p>
            <p className="text-xs font-medium tracking-wider text-sky-200 uppercase">
              PT IWIP • HSE Department
            </p>
          </div>
        </div>

        {/* Konten Utama Kiri */}
        <div className="relative z-10 my-auto max-w-md space-y-6 py-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-sky-100 ring-1 ring-white/20 backdrop-blur-sm">
            <ShieldCheck className="size-3.5 text-emerald-300" />
            Portal Trainer, Admin &amp; Supervisor
          </div>

          <div className="space-y-3">
            <h2 className="text-3xl font-bold tracking-tight text-white xl:text-4xl">
              Pelaporan Kegiatan K3 Lebih Cepat &amp; Terukur
            </h2>
            <p className="text-sm leading-relaxed text-sky-100/85">
              Catat aktivitas pengajaran harian, pantau realisasi materi keselamatan kerja, dan
              kelola laporan kegiatan trainer dalam satu sistem terpadu.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-3 rounded-xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-sm">
              <ClipboardCheck className="mt-0.5 size-5 shrink-0 text-sky-200" />
              <div>
                <p className="text-sm font-semibold text-white">Terhubung Otomatis</p>
                <p className="text-xs text-sky-100/80">
                  Gunakan email kantor agar akun langsung tertaut dengan data trainer Anda.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-sm">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-300" />
              <div>
                <p className="text-sm font-semibold text-white">Monitoring Real-Time</p>
                <p className="text-xs text-sky-100/80">
                  Admin dan supervisor dapat meninjau progres laporan kegiatan secara langsung.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Kiri */}
        <p className="relative z-10 text-xs text-sky-200/75">
          © {new Date().getFullYear()} PT IWIP • Sistem Laporan Kegiatan Trainer K3
        </p>
      </div>

      {/* Panel Kanan — Form Masuk / Daftar */}
      <div className="relative flex flex-1 flex-col justify-center overflow-hidden px-4 py-10 sm:px-8">
        {/* Glow halus untuk mobile/tablet */}
        <div className="pointer-events-none absolute inset-0 lg:hidden">
          <div className="absolute -top-36 -left-28 size-80 rounded-full bg-primary/15 blur-[100px]" />
          <div className="absolute -right-28 -bottom-36 size-80 rounded-full bg-primary/10 blur-[100px]" />
        </div>

        <div className="relative mx-auto w-full max-w-[430px]">
          {/* Header Brand Mobile */}
          <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-xs font-bold text-primary-foreground shadow-sm">
              IW
            </div>
            <div>
              <p className="text-sm font-semibold leading-tight">Laporan Kegiatan Trainer K3</p>
              <p className="text-xs font-medium text-muted-foreground">PT IWIP</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-card/95 p-6 shadow-xl shadow-slate-950/5 backdrop-blur-md sm:p-8">
            {/* Tab Switcher Masuk / Daftar */}
            <div className="mb-6 grid grid-cols-2 rounded-xl bg-muted p-1">
              <button
                type="button"
                onClick={() => switchMode("masuk")}
                className={`rounded-lg py-2 text-sm font-medium transition-all ${
                  mode === "masuk"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => switchMode("daftar")}
                className={`rounded-lg py-2 text-sm font-medium transition-all ${
                  mode === "daftar"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Daftar
              </button>
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight">
                {mode === "masuk" ? "Selamat Datang" : "Buat Akun Baru"}
              </h1>
              <p className="text-sm text-muted-foreground">
                Gunakan email kantor Anda agar otomatis tertaut ke data trainer.
              </p>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "daftar" && (
                <div className="space-y-1.5">
                  <Label htmlFor="nama">Nama lengkap</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="nama"
                      className="h-11 pl-9"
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
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    className="h-11 pl-9"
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
                      className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Lupa password?
                    </Link>
                  )}
                </div>
                <PasswordInput
                  id="password"
                  className="h-11"
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={mode === "masuk" ? "current-password" : "new-password"}
                />
              </div>

              {mode === "daftar" && (
                <div className="space-y-1.5">
                  <Label htmlFor="konfirmasi">Konfirmasi kata sandi</Label>
                  <PasswordInput
                    id="konfirmasi"
                    className="h-11"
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
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <div className="flex-1">
                    <p>{pesanError}</p>
                    {mode === "daftar" && pesanError.startsWith("Email sudah terdaftar") && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="mt-2 h-8 border-destructive/30 bg-background text-foreground"
                        onClick={() => switchMode("masuk")}
                      >
                        Login Sekarang
                      </Button>
                    )}
                  </div>
                </div>
              )}

              <Button type="submit" size="lg" className="h-11 w-full font-semibold" disabled={busy}>
                {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
                {busy ? "Memproses…" : mode === "masuk" ? "Masuk" : "Daftar Akun"}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                atau
              </span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-11 w-full gap-2.5 font-medium"
              onClick={masukGoogle}
              disabled={busy}
            >
              <GoogleIcon />
              Lanjutkan dengan Google
            </Button>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "masuk" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
              <button
                type="button"
                className="font-semibold text-primary underline-offset-4 hover:underline"
                onClick={() => switchMode(mode === "masuk" ? "daftar" : "masuk")}
              >
                {mode === "masuk" ? "Daftar" : "Masuk"}
              </button>
            </p>
          </div>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            Akun baru terdaftar sebagai Trainer. Peran Admin/Supervisor ditetapkan oleh pengelola
            sistem.
          </p>
        </div>
      </div>
    </div>
  );
}
