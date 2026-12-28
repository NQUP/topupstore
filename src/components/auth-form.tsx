"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Gamepad2,
  LoaderCircle,
  LockKeyhole,
} from "lucide-react";
import { FormEvent, useState } from "react";

import { isApiError } from "@/lib/client-api";

type Mode = "login" | "register";

function safeNext(value: string | undefined, fallback: string) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

export default function AuthForm({
  mode,
  nextPath,
}: {
  mode: Mode;
  nextPath?: string;
}) {
  const isLogin = mode === "login";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Email dan password wajib diisi.");
      return;
    }
    if (!isLogin && password.length < 12) {
      setError("Password harus terdiri dari minimal 12 karakter.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(
        isLogin ? "/api/auth/login" : "/api/auth/register",
        {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isLogin
              ? { email, password }
              : {
                  email,
                  password,
                  ...(fullName.trim() ? { fullName: fullName.trim() } : {}),
                },
          ),
        },
      );
      const body = (await response.json().catch(() => null)) as {
        data?: { user?: { role?: string } };
        error?: { message?: string; details?: Record<string, string> };
      } | null;
      if (!response.ok) throw body?.error ?? { message: "Autentikasi gagal." };
      const fallback =
        isLogin && body?.data?.user?.role === "ADMIN" ? "/admin" : "/";
      window.location.assign(safeNext(nextPath, fallback));
    } catch (caught) {
      setError(
        isApiError(caught)
          ? caught.message
          : "Autentikasi gagal. Silakan coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="relative isolate overflow-hidden bg-slate-50 py-12 sm:py-20">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_10%_5%,rgba(196,181,253,.6),transparent_30%),radial-gradient(circle_at_95%_60%,rgba(125,211,252,.5),transparent_30%)]" />
      <div className="page-shell grid max-w-5xl overflow-hidden rounded-3xl border border-white bg-white shadow-2xl shadow-slate-900/10 lg:grid-cols-[.85fr_1.15fr]">
        <aside className="hidden bg-slate-950 p-10 text-white lg:block">
          <div className="grid size-11 place-items-center rounded-2xl bg-violet-500">
            <Gamepad2 className="size-6" />
          </div>
          <h1 className="mt-16 text-4xl font-black tracking-[-.06em]">
            Semua pesanan Anda, dalam satu tempat.
          </h1>
          <p className="mt-5 text-sm leading-7 text-slate-300">
            Akun TopupStore membantu menjaga pesanan Anda tetap terhubung dan
            mudah dipantau.
          </p>
          <div className="mt-12 grid gap-5 text-sm text-slate-300">
            <span className="flex items-center gap-3">
              <CheckCircle2 className="size-5 text-violet-300" /> Cookie sesi
              aman, tanpa localStorage
            </span>
            <span className="flex items-center gap-3">
              <CheckCircle2 className="size-5 text-violet-300" /> Riwayat
              pesanan pribadi
            </span>
          </div>
        </aside>
        <div className="p-6 sm:p-10">
          <div className="lg:hidden">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-black text-violet-700"
            >
              <Gamepad2 className="size-5" /> TopupStore
            </Link>
          </div>
          <span className="eyebrow mt-8 lg:mt-0">
            <LockKeyhole className="size-3.5" /> Akun pelanggan
          </span>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900">
            {isLogin ? "Selamat datang kembali" : "Buat akun Anda"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {isLogin
              ? "Masuk untuk melanjutkan ke pesanan dan melihat riwayat Anda."
              : "Daftar untuk menyimpan dan memantau pesanan Anda dengan lebih mudah."}
          </p>
          <form onSubmit={submit} className="mt-7 grid gap-5">
            {!isLogin ? (
              <label className="grid gap-2 text-sm font-bold text-slate-700">
                Nama lengkap{" "}
                <input
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  className="input-base"
                  autoComplete="name"
                  placeholder="Nama Anda"
                />
              </label>
            ) : null}
            <label className="grid gap-2 text-sm font-bold text-slate-700">
              Email{" "}
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="input-base"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
              />
            </label>
            <label className="grid gap-2 text-sm font-bold text-slate-700">
              Password{" "}
              <span className="relative">
                <input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input-base pr-12"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  placeholder={
                    isLogin ? "Masukkan password" : "Minimal 12 karakter"
                  }
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-violet-700"
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </span>
            </label>
            {!isLogin ? (
              <p className="-mt-2 text-xs leading-5 text-slate-500">
                Gunakan minimal 12 karakter untuk menjaga keamanan akun.
              </p>
            ) : null}
            {error ? (
              <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </p>
            ) : null}
            <button disabled={submitting} className="btn-primary mt-1 w-full">
              {submitting ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" /> Memproses...
                </>
              ) : (
                <>
                  {isLogin ? "Masuk" : "Daftar"}{" "}
                  <ArrowRight className="size-4" />
                </>
              )}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">
            {isLogin ? "Belum memiliki akun?" : "Sudah memiliki akun?"}{" "}
            <Link
              href={isLogin ? "/register" : "/login"}
              className="font-bold text-violet-700 hover:text-violet-900"
            >
              {isLogin ? "Daftar sekarang" : "Masuk"}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
