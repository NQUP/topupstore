"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, CircleAlert, PackageOpen, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { formatMoney, getGame, isApiError, type GameDetail, type Product } from "@/lib/client-api";

type InputField = { name: string; label?: string; placeholder?: string; required?: boolean };

function getInputFields(inputSchema: unknown): InputField[] {
  if (typeof inputSchema !== "object" || inputSchema === null || !("fields" in inputSchema)) return [{ name: "playerId", label: "User ID", required: true }];
  const fields = (inputSchema as { fields?: unknown }).fields;
  if (!Array.isArray(fields)) return [{ name: "playerId", label: "User ID", required: true }];
  return fields.map((field, index) => {
    if (typeof field === "string") return { name: field, label: field.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()), required: true };
    if (typeof field === "object" && field !== null && "name" in field && typeof field.name === "string") {
      const value = field as { name: string; label?: unknown; placeholder?: unknown; required?: unknown };
      return { name: value.name, label: typeof value.label === "string" ? value.label : value.name, placeholder: typeof value.placeholder === "string" ? value.placeholder : undefined, required: value.required !== false };
    }
    return { name: `field${index + 1}`, label: `Data pemain ${index + 1}`, required: true };
  }).slice(0, 6);
}

export default function GameDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const [pageState, setPageState] = useState<{
    slug: string;
    status: "loading" | "ready" | "error";
    game: GameDetail | null;
    error: string | null;
  }>({ slug, status: "loading", game: null, error: null });
  const [selected, setSelected] = useState<Product | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    getGame(slug)
      .then((result) => {
        if (active) setPageState({ slug, status: "ready", game: result, error: null });
      })
      .catch((caught) => {
        if (!active) return;
        setPageState({
          slug,
          status: "error",
          game: null,
          error: isApiError(caught) ? caught.message : "Game tidak dapat dimuat.",
        });
      });
    return () => { active = false; };
  }, [slug]);
  const isCurrentSlug = pageState.slug === slug;
  const loading = !isCurrentSlug || pageState.status === "loading";
  const game = isCurrentSlug && pageState.status === "ready" ? pageState.game : null;
  const error = isCurrentSlug && pageState.status === "error" ? pageState.error : null;
  const fields = useMemo(() => getInputFields(game?.inputSchema), [game?.inputSchema]);
  const selectedProduct = game?.products.find((product) => product.id === selected?.id) ?? null;
  const validInput = fields.every((field) => !field.required || values[field.name]?.trim());

  function proceed() {
    if (!selectedProduct || !validInput || !game) return;
    sessionStorage.setItem("topupstore_checkout_draft", JSON.stringify({ gameSlug: game.slug, gameProductId: selectedProduct.id, customerInput: values }));
    router.push(`/checkout?game=${encodeURIComponent(game.slug)}&product=${encodeURIComponent(selectedProduct.id)}`);
  }

  if (loading) return <GameDetailSkeleton />;
  if (error || !game) return <section className="page-shell section-space"><Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-violet-700"><ArrowLeft className="size-4" /> Kembali ke beranda</Link><div className="card mt-6 grid place-items-center px-6 py-16 text-center"><CircleAlert className="size-10 text-rose-500" /><h1 className="mt-4 text-xl font-black text-slate-900">Game tidak tersedia</h1><p className="mt-2 text-sm text-slate-500">{error ?? "Game yang Anda pilih tidak ditemukan atau sedang tidak aktif."}</p></div></section>;

  return (
    <section className="page-shell section-space">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-violet-700">
        <ArrowLeft className="size-4" aria-hidden="true" /> Semua game
      </Link>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="flex min-h-44 items-end bg-[radial-gradient(circle_at_85%_10%,rgba(125,211,252,.8),transparent_30%),linear-gradient(135deg,#4c1d95,#1e3a8a)] p-6">
              <div className="grid size-16 place-items-center rounded-3xl bg-white/15 text-3xl font-black text-white backdrop-blur">
                {game.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="ml-4">
                <p className="text-xs font-bold uppercase tracking-widest text-violet-200">{game.category.name}</p>
                <h1 className="mt-1 text-2xl font-black tracking-tight text-white">{game.name}</h1>
                <p className="mt-1 text-sm text-slate-200">{game.publisher ?? "Top up tersedia"}</p>
              </div>
            </div>
            <div className="p-6">
              <p className="text-sm leading-6 text-slate-600">
                {game.description ?? "Pilih nominal top up, lengkapi data pemain, lalu lanjutkan untuk mengonfirmasi pesanan Anda."}
              </p>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-xl bg-violet-100 text-sm font-black text-violet-700">1</span>
              <div>
                <h2 className="font-bold text-slate-900">Masukkan data pemain</h2>
                <p className="text-sm text-slate-600">Pastikan data sesuai dengan akun game Anda.</p>
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {fields.map((field) => (
                <label key={field.name} className="grid gap-2 text-sm font-semibold text-slate-700">
                  <span>{field.label}{field.required ? <span className="text-rose-600"> *</span> : null}</span>
                  <input
                    className="input-base"
                    value={values[field.name] ?? ""}
                    onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                    placeholder={field.placeholder ?? `Masukkan ${field.label?.toLowerCase()}`}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-xl bg-violet-100 text-sm font-black text-violet-700">2</span>
              <div>
                <h2 className="font-bold text-slate-900">Pilih nominal</h2>
                <p className="text-sm text-slate-600">Harga selalu diverifikasi kembali saat membuat pesanan.</p>
              </div>
            </div>
            {game.products.length ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {game.products.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => setSelected(product)}
                    aria-pressed={selectedProduct?.id === product.id}
                    className={`rounded-2xl border p-4 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${
                      selectedProduct?.id === product.id
                        ? "border-violet-500 bg-violet-50 ring-2 ring-violet-100"
                        : "border-slate-200 bg-white hover:border-violet-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{product.denomination ?? product.name}</p>
                        <p className="mt-1 text-sm text-slate-600">{product.name}</p>
                      </div>
                      {selectedProduct?.id === product.id ? <CheckCircle2 className="size-5 shrink-0 text-violet-700" aria-hidden="true" /> : null}
                    </div>
                    <p className="mt-4 text-sm font-black text-violet-800">{formatMoney(product.sellingPrice, product.currency)}</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl bg-slate-50 px-5 py-10 text-center">
                <PackageOpen className="mx-auto size-8 text-slate-500" aria-hidden="true" />
                <p className="mt-3 text-sm font-bold text-slate-700">Nominal belum tersedia</p>
                <p className="mt-1 text-sm text-slate-600">Game ini belum memiliki produk aktif.</p>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-fit">
          <div className="card p-5">
            <h2 className="font-black text-slate-900">Ringkasan pilihan</h2>
            <div className="mt-5 space-y-3 border-y border-slate-100 py-4 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-600">Game</span>
                <span className="text-right font-bold text-slate-800">{game.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-600">Nominal</span>
                <span className="text-right font-bold text-slate-800">{selectedProduct?.denomination ?? "Belum dipilih"}</span>
              </div>
            </div>
            <div className="mt-4 flex justify-between gap-4">
              <span className="text-sm text-slate-600">Harga produk</span>
              <span className="font-black text-slate-900">
                {selectedProduct ? formatMoney(selectedProduct.sellingPrice, selectedProduct.currency) : "-"}
              </span>
            </div>
            <button type="button" onClick={proceed} disabled={!selectedProduct || !validInput} className="btn-primary mt-5 w-full">
              Lanjutkan <ArrowRight className="size-4" aria-hidden="true" />
            </button>
            {!validInput ? <p className="mt-3 text-center text-sm text-slate-600">Lengkapi data pemain terlebih dahulu.</p> : null}
            <div className="mt-5 flex gap-2 rounded-xl bg-slate-50 p-3 text-sm leading-5 text-slate-600">
              <ShieldCheck className="size-4 shrink-0 text-violet-700" aria-hidden="true" />
              Nominal dan harga akan diperiksa ulang oleh server sebelum pesanan dibuat.
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

function GameDetailSkeleton() { return <section className="page-shell section-space"><div className="skeleton h-4 w-28" /><div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]"><div className="space-y-6"><div className="skeleton h-60" /><div className="skeleton h-52" /><div className="skeleton h-80" /></div><div className="skeleton h-72" /></div></section>; }
