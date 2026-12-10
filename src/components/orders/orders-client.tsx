"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, LogIn, PackageOpen } from "lucide-react";
import { useEffect, useState } from "react";

import { formatMoney, getCurrentUser, getOrders, isApiError, type Order } from "@/lib/client-api";

function statusClass(status: string) {
  if (["COMPLETED", "SUCCESS", "PAID"].includes(status)) return "bg-emerald-100 text-emerald-700";
  if (["FAILED", "CANCELLED", "EXPIRED"].includes(status)) return "bg-rose-100 text-rose-700";
  if (status === "PROCESSING") return "bg-blue-100 text-blue-700";
  return "bg-amber-100 text-amber-700";
}
function statusLabel(status: string) { return status.replaceAll("_", " "); }

export default function OrdersClient() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { getCurrentUser().then(() => getOrders()).then(setOrders).catch((caught) => { if (isApiError(caught) && caught.code === "UNAUTHENTICATED") setUnauthenticated(true); else setError(isApiError(caught) ? caught.message : "Riwayat pesanan tidak dapat dimuat."); }).finally(() => setLoading(false)); }, []);

  if (loading) return <section className="page-shell section-space"><div className="skeleton h-9 w-52" /><div className="mt-7 space-y-3">{Array.from({ length: 4 }).map((_, index) => <div className="skeleton h-24" key={index} />)}</div></section>;
  if (unauthenticated) return <section className="page-shell section-space"><div className="card mx-auto max-w-lg px-6 py-14 text-center"><LogIn className="mx-auto size-10 text-violet-600" /><h1 className="mt-4 text-2xl font-black text-slate-900">Masuk untuk melihat pesanan</h1><p className="mt-2 text-sm leading-6 text-slate-500">Riwayat hanya tersedia untuk akun yang membuat pesanan tersebut.</p><Link href="/login?next=/orders" className="btn-primary mt-6">Masuk <ArrowRight className="size-4" /></Link></div></section>;
  return <section className="page-shell section-space"><span className="eyebrow"><ClipboardList className="size-3.5" /> Akun saya</span><h1 className="section-title mt-3">Riwayat pesanan</h1><p className="mt-2 text-sm text-slate-500">Pantau setiap pesanan yang terhubung dengan akun Anda.</p>{error ? <div className="card mt-7 px-5 py-10 text-center"><p className="font-bold text-rose-600">{error}</p></div> : orders.length ? <div className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white">{orders.map((order) => <OrderRow key={order.id} order={order} />)}</div> : <div className="card mt-7 grid place-items-center px-6 py-16 text-center"><PackageOpen className="size-10 text-violet-400" /><h2 className="mt-4 font-black text-slate-900">Belum ada pesanan</h2><p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">Pesanan yang Anda buat akan muncul di sini agar mudah dipantau.</p><Link href="/#games" className="btn-primary mt-6">Cari game</Link></div>}</section>;
}

function OrderRow({ order }: { order: Order }) { const item = order.items[0]; return <Link href={`/orders/${order.id}`} className="group flex flex-col gap-4 border-b border-slate-100 px-5 py-5 last:border-0 transition hover:bg-violet-50/50 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-center gap-4"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-violet-100 text-violet-700"><PackageOpen className="size-5" /></span><div className="min-w-0"><p className="truncate font-bold text-slate-900">{item?.gameName ?? "Pesanan game"}</p><p className="mt-1 truncate text-sm text-slate-500">{item?.denomination ?? item?.productName ?? order.orderNumber}</p><p className="mt-1 text-xs text-slate-400">{new Date(order.createdAt).toLocaleString("id-ID")}</p></div></div><div className="flex items-center justify-between gap-4 sm:justify-end"><span className={`status-pill ${statusClass(order.status)}`}>{statusLabel(order.status)}</span><span className="font-black text-slate-900">{formatMoney(order.totalAmount, order.currency)}</span><ArrowRight className="size-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-violet-700" /></div></Link>; }
export { statusClass, statusLabel };
