"use client";

import { useEffect, useState } from "react";
import { Activity, CircleAlert, ClipboardList, CreditCard, Gamepad2, RefreshCw, Users } from "lucide-react";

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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-violet-700">Ringkasan toko</p>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-950">Overview</h2>
          <p className="mt-1 text-sm text-slate-600">Pantau transaksi dan katalog TopupStore.</p>
        </div>
        <button
          type="button"
          onClick={() => { setLoading(true); setReload((value) => value + 1); }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-violet-600"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" /> Perbarui
        </button>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900" role="alert">
          <span className="inline-flex items-center gap-2 text-sm font-semibold"><CircleAlert className="size-5" aria-hidden="true" /> {error}</span>
          <button type="button" onClick={() => { setLoading(true); setReload((value) => value + 1); }} className="text-sm font-bold underline">Coba lagi</button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {metricCards.map(({ key, label, icon: Icon, format, tone }) => (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={key}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-600">{label}</p>
                {loading ? (
                  <div className="skeleton mt-4 h-8 w-32" aria-label="Memuat statistik" />
                ) : (
                  <p className="mt-3 text-2xl font-black tracking-tight text-slate-950">
                    {metrics ? format(metrics[key]) : "—"}
                  </p>
                )}
              </div>
              <span className={`grid size-11 place-items-center rounded-xl ${toneClasses[tone]}`}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </div>
          </article>
        ))}
      </div>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_.6fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-violet-100 text-violet-700">
              <Activity className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-extrabold text-slate-950">Status operasional</h3>
              <p className="text-sm text-slate-600">Data ringkasan terbaru dari server.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-600">Transaksi berhasil</p>
              <p className="mt-1 text-xl font-black text-slate-950">{loading ? "—" : (metrics?.successfulTransactions ?? "—")}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-600">Transaksi diproses</p>
              <p className="mt-1 text-xl font-black text-slate-950">{loading ? "—" : (metrics?.pendingTransactions ?? "—")}</p>
            </div>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <span className="grid size-10 place-items-center rounded-xl bg-blue-100 text-blue-700">
            <Users className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-semibold text-slate-600">Pengguna terdaftar</p>
          <p className="mt-1 text-2xl font-black text-slate-950">{loading ? "—" : (metrics?.users ?? "—")}</p>
          <p className="mt-2 text-sm text-slate-600">Akun yang tercatat pada platform.</p>
        </div>
      </section>
    </div>
  );
}
