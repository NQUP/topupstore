"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, CircleAlert, ClipboardList, CreditCard, Gamepad2, Package, RefreshCw, Tag, Users } from "lucide-react";

import {
  adminRequest,
  formatAdminMoney,
  getAdminErrorMessage,
  type AdminOverviewMetrics,
} from "@/lib/admin/client";

const metricCards = [
  { key: "totalOrders", label: "Total pesanan", icon: ClipboardList, format: (value: number | string) => value.toLocaleString("id-ID"), tone: "violet" },
  { key: "pendingOrders", label: "Pesanan pending", icon: Activity, format: (value: number | string) => value.toLocaleString("id-ID"), tone: "amber" },
  { key: "successfulRevenue", label: "Pendapatan berhasil", icon: CreditCard, format: (value: number | string) => formatAdminMoney(String(value)), tone: "emerald" },
  { key: "activeGames", label: "Game aktif", icon: Gamepad2, format: (value: number | string) => value.toLocaleString("id-ID"), tone: "blue" },
] as const;

const toneClasses = {
  violet: "bg-violet-100 text-violet-700",
  amber: "bg-amber-100 text-amber-700",
  emerald: "bg-emerald-100 text-emerald-700",
  blue: "bg-blue-100 text-blue-700",
};

export default function AdminOverview() {
  const [metrics, setMetrics] = useState<AdminOverviewMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    adminRequest<{ metrics: AdminOverviewMetrics }>("/api/admin/overview")
      .then((result) => {
        if (active) {
          setMetrics(result.metrics);
          setError(null);
        }
      })
      .catch((caught: unknown) => {
        if (active) setError(getAdminErrorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reload]);

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950 px-5 py-6 text-white shadow-xl shadow-violet-950/10 sm:px-7 sm:py-8">
        <div className="absolute -right-10 -top-20 -z-10 size-64 rounded-full bg-violet-500/20 blur-3xl" aria-hidden="true" />
        <div className="absolute bottom-0 right-1/3 -z-10 size-40 rounded-full bg-blue-500/10 blur-3xl" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[.12em] text-violet-100">
              <Activity className="size-3.5" aria-hidden="true" /> Ringkasan toko
            </p>
            <h2 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">Pantau operasional toko</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300 sm:text-base">
              Statistik pesanan, pendapatan, dan katalog TopupStore dalam satu tempat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => { setLoading(true); setReload((value) => value + 1); }}
            disabled={loading}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/15 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            {loading ? "Memuat..." : "Perbarui statistik"}
          </button>
        </div>
      </section>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900" role="alert">
          <span className="inline-flex items-center gap-2 text-sm font-semibold"><CircleAlert className="size-5" aria-hidden="true" /> {error}</span>
          <button type="button" onClick={() => { setLoading(true); setReload((value) => value + 1); }} className="rounded-lg px-3 py-2 text-sm font-bold underline underline-offset-2 hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-rose-700">Coba lagi</button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {metricCards.map(({ key, label, icon: Icon, format, tone }) => (
          <article className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5" key={key}>
            <div className={`absolute inset-x-0 top-0 h-1 ${
              tone === "violet" ? "bg-violet-500" : tone === "amber" ? "bg-amber-400" : tone === "emerald" ? "bg-emerald-500" : "bg-blue-500"
            }`} aria-hidden="true" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-600">{label}</p>
                {loading ? (
                  <div className="skeleton mt-4 h-8 w-32" role="status" aria-label={`Memuat ${label.toLowerCase()}`} />
                ) : (
                  <p className="mt-3 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                    {metrics ? format(metrics[key]) : "—"}
                  </p>
                )}
              </div>
              <span className={`grid size-11 place-items-center rounded-2xl ring-1 ring-inset ring-black/5 transition-transform group-hover:scale-105 ${toneClasses[tone]}`}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </div>
          </article>
        ))}
      </div>

      <section className="grid gap-4 xl:grid-cols-[1.4fr_.6fr]">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-violet-100 text-violet-700">
              <Activity className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-extrabold text-slate-950">Status operasional</h3>
              <p className="text-sm text-slate-600">Ringkasan transaksi berdasarkan data terbaru.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
              <p className="text-sm font-semibold text-slate-600">Transaksi berhasil</p>
              <p className="mt-1 text-2xl font-black text-slate-950">{loading ? "—" : (metrics?.successfulTransactions ?? "—")}</p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
              <p className="text-sm font-semibold text-slate-600">Transaksi diproses</p>
              <p className="mt-1 text-2xl font-black text-slate-950">{loading ? "—" : (metrics?.pendingTransactions ?? "—")}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <span className="grid size-10 place-items-center rounded-2xl bg-blue-100 text-blue-700">
            <Users className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-semibold text-slate-600">Pengguna terdaftar</p>
          <p className="mt-1 text-2xl font-black text-slate-950">{loading ? "—" : (metrics?.users ?? "—")}</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">Akun yang tercatat pada platform.</p>
        </div>
      </section>

      <section>
        <div className="mb-3">
          <h3 className="font-extrabold text-slate-950">Akses cepat</h3>
          <p className="mt-1 text-sm text-slate-600">Kelola isi katalog tanpa meninggalkan dashboard.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { href: "/admin/categories", label: "Kategori", detail: "Atur kelompok game", icon: Tag, tone: "text-violet-700 bg-violet-100" },
            { href: "/admin/games", label: "Game", detail: "Perbarui katalog game", icon: Gamepad2, tone: "text-blue-700 bg-blue-100" },
            { href: "/admin/products", label: "Produk", detail: "Atur nominal dan harga", icon: Package, tone: "text-emerald-700 bg-emerald-100" },
          ].map(({ href, label, detail, icon: Icon, tone }) => (
            <Link
              href={href}
              key={href}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-lg hover:shadow-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            >
              <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tone}`}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold text-slate-900">{label}</span>
                <span className="mt-0.5 block text-sm text-slate-600">{detail}</span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-violet-700" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
