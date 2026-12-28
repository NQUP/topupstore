"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, CircleAlert, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { createOrder, formatMoney, getCurrentUser, getGame, isApiError, type CurrentUser, type GameDetail, type Product } from "@/lib/client-api";

type Draft = { gameSlug: string; gameProductId: string; customerInput: Record<string, string> };

export default function CheckoutClient({ gameSlug, productId }: { gameSlug: string; productId: string }) {
  const router = useRouter();
  const [game, setGame] = useState<GameDetail | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [customerInput] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const draft = JSON.parse(
        sessionStorage.getItem("topupstore_checkout_draft") ?? "null",
      ) as Draft | null;
      return draft?.gameSlug === gameSlug && draft.gameProductId === productId
        ? draft.customerInput
        : {};
    } catch {
      return {};
    }
  });
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getGame(gameSlug), getCurrentUser().catch(() => null)])
      .then(([gameData, userData]) => { const selected = gameData.products.find((item) => item.id === productId) ?? null; setGame(gameData); setProduct(selected); setUser(userData); if (!selected) setError("Produk tidak ditemukan atau sudah tidak aktif."); })
      .catch((caught) => setError(isApiError(caught) ? caught.message : "Checkout tidak dapat dimuat."))
      .finally(() => setLoading(false));
  }, [gameSlug, productId]);

  async function submit() {
    if (!product || !game || !user || submitting) return;
    const values = Object.fromEntries(Object.entries(customerInput).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value));
    if (!Object.keys(values).length) { setError("Data pemain belum lengkap. Kembali ke halaman game untuk mengisinya."); return; }
    setSubmitting(true); setError(null);
    try {
      const payload = { gameProductId: product.id, customerInput: values, ...(phone.trim() ? { phone: phone.trim() } : {}) };
      const scope = `topupstore_checkout_key:${user.id}:${product.id}`;
      const serialized = JSON.stringify(payload);
      const saved = JSON.parse(sessionStorage.getItem(scope) ?? "null") as { key: string; payload: string } | null;
      const key = saved?.payload === serialized ? saved.key : crypto.randomUUID();
      sessionStorage.setItem(scope, JSON.stringify({ key, payload: serialized }));
      const order = await createOrder(payload, key);
      sessionStorage.removeItem(scope);
      sessionStorage.removeItem("topupstore_checkout_draft");
      router.push(`/orders/${order.id}`);
    } catch (caught) {
      if (isApiError(caught) && caught.code === "UNAUTHENTICATED") { router.push(`/login?next=${encodeURIComponent(`/checkout?game=${gameSlug}&product=${productId}`)}`); return; }
      setError(isApiError(caught) ? caught.message : "Pesanan belum dapat dibuat. Silakan coba lagi.");
    } finally { setSubmitting(false); }
  }

  if (loading) return <section className="page-shell section-space"><div className="skeleton h-7 w-44" /><div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]"><div className="skeleton h-100" /><div className="skeleton h-72" /></div></section>;
  if (error && (!game || !product)) return <section className="page-shell section-space"><Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-violet-700"><ArrowLeft className="size-4" /> Beranda</Link><div className="card mt-6 grid place-items-center px-6 py-16 text-center"><CircleAlert className="size-10 text-rose-500" /><h1 className="mt-4 text-xl font-black text-slate-900">Checkout tidak tersedia</h1><p className="mt-2 text-sm text-slate-500">{error}</p></div></section>;
  if (!game || !product) return null;

  return <section className="page-shell section-space"><Link href={`/game/${game.slug}`} className="inline-flex items-center gap-2 text-sm font-bold text-violet-700"><ArrowLeft className="size-4" /> Kembali ke pilihan nominal</Link><div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]"><div className="card p-5 sm:p-7"><span className="eyebrow"><LockKeyhole className="size-3.5" /> Konfirmasi pesanan</span><h1 className="mt-3 text-2xl font-black tracking-tight text-slate-900">Satu langkah terakhir</h1><p className="mt-2 text-sm leading-6 text-slate-500">Periksa kembali data pemain dan ringkasan pesanan. Status pembayaran belum dapat diubah dari halaman ini.</p>{!user ? <div className="mt-7 rounded-2xl border border-violet-100 bg-violet-50 p-5"><h2 className="font-bold text-slate-900">Masuk untuk melanjutkan</h2><p className="mt-1 text-sm text-slate-600">Pesanan ditautkan ke akun Anda agar dapat dipantau dengan aman.</p><div className="mt-4 flex flex-wrap gap-3"><Link href={`/login?next=${encodeURIComponent(`/checkout?game=${gameSlug}&product=${productId}`)}`} className="btn-primary">Masuk</Link><Link href={`/register?next=${encodeURIComponent(`/checkout?game=${gameSlug}&product=${productId}`)}`} className="btn-secondary">Daftar</Link></div></div> : <><div className="mt-7 rounded-2xl bg-slate-50 p-4 text-sm"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Akun pemesan</p><p className="mt-1 font-bold text-slate-800">{user.email}</p></div><div className="mt-6"><h2 className="font-bold text-slate-900">Data pemain</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{Object.entries(customerInput).map(([key, value]) => <div key={key} className="rounded-xl border border-slate-200 px-4 py-3"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{key.replace(/([A-Z])/g, " $1")}</p><p className="mt-1 break-all text-sm font-bold text-slate-700">{value || "-"}</p></div>)}</div>{!Object.keys(customerInput).length ? <p className="mt-3 text-sm text-rose-600">Data pemain belum tersedia. Kembali ke halaman game untuk mengisinya.</p> : null}</div><label className="mt-6 grid gap-2 text-sm font-semibold text-slate-700">Nomor WhatsApp (opsional)<input className="input-base" value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" placeholder="Contoh: 0812xxxx" /></label>{error ? <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}</>}</div><aside className="lg:sticky lg:top-24 lg:h-fit"><div className="card p-5"><h2 className="font-black text-slate-900">Ringkasan pesanan</h2><div className="mt-5 border-y border-slate-100 py-4"><p className="font-bold text-slate-900">{game.name}</p><p className="mt-1 text-sm text-slate-500">{product.denomination ?? product.name}</p></div><div className="mt-4 flex justify-between text-sm"><span className="text-slate-500">Harga produk</span><span className="font-bold text-slate-900">{formatMoney(product.sellingPrice, product.currency)}</span></div><div className="mt-3 flex justify-between border-t border-slate-100 pt-4"><span className="font-bold text-slate-700">Total sementara</span><span className="text-lg font-black text-violet-700">{formatMoney(product.sellingPrice, product.currency)}</span></div><p className="mt-2 text-xs leading-5 text-slate-500">Total akhir dihitung ulang oleh server ketika pesanan dibuat.</p><button type="button" disabled={!user || !Object.keys(customerInput).length || submitting} onClick={submit} className="btn-primary mt-5 w-full">{submitting ? <><LoaderCircle className="size-4 animate-spin" /> Membuat pesanan...</> : <><CheckCircle2 className="size-4" /> Konfirmasi pesanan</>}</button><div className="mt-5 flex gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500"><ShieldCheck className="size-4 shrink-0 text-violet-600" /> Nominal dan status transaksi tidak dapat ditentukan dari browser.</div></div></aside></div></section>;
}
