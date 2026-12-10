"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Gamepad2,
  Headphones,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

import { formatMoney } from "@/lib/client-api";
import { HOME_CATEGORIES, type HomeCategory, type HomeGame } from "@/lib/home-catalog";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-slate-950">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(124,58,237,.55),transparent_28%),radial-gradient(circle_at_80%_0%,rgba(14,165,233,.42),transparent_25%)]" />
      <div className="page-shell relative grid gap-9 py-12 sm:py-16 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-12 lg:py-20">
        <div className="max-w-2xl">
          <span className="eyebrow bg-white/10 text-violet-200 ring-1 ring-white/15">
            <Sparkles className="size-4" aria-hidden="true" /> Promo akhir tahun
          </span>
          <h1 className="mt-5 text-4xl leading-tight font-black tracking-[-.05em] text-white sm:text-5xl lg:text-6xl">
            Top up game favoritmu tanpa ribet.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
            Pilih game, tentukan nominal, lalu lanjutkan pesanan dengan harga yang selalu diverifikasi.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="#games" className="btn-primary">
              <Gamepad2 className="size-4" aria-hidden="true" /> Mulai top up
            </Link>
            <Link href="/check-order" className="btn-outline-light">
              Cek pesanan
            </Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-white backdrop-blur">
              <p className="text-sm font-medium text-slate-300">Proses</p>
              <p className="mt-1 text-xl font-black sm:text-2xl">&lt; 1 menit</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-white backdrop-blur">
              <p className="text-sm font-medium text-slate-300">Dipercaya pemain</p>
              <p className="mt-1 text-xl font-black sm:text-2xl">50 rb+</p>
            </div>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-white shadow-xl backdrop-blur sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-violet-200">PESANAN ANDA</p>
                <p className="mt-1 text-base font-extrabold">Selesai dalam 3 langkah</p>
              </div>
              <BadgeCheck className="size-6 shrink-0 text-cyan-300" aria-hidden="true" />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm font-semibold text-slate-200">
              {["Pilih game", "Isi data", "Konfirmasi"].map((step, index) => (
                <div className="rounded-xl bg-white/10 px-2 py-2.5" key={step}>
                  <span className="mr-1.5 font-black text-violet-300">{index + 1}</span>{step}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

type CategoryChipsProps = {
  activeCategory: HomeCategory | "Semua";
  onSelect: (category: HomeCategory | "Semua") => void;
};

export function CategoryChips({ activeCategory, onSelect }: CategoryChipsProps) {
  const categories: Array<HomeCategory | "Semua"> = ["Semua", ...HOME_CATEGORIES];
  return (
    <div className="mt-5 flex flex-wrap gap-2.5" aria-label="Filter kategori game">
      {categories.map((category) => {
        const active = activeCategory === category;
        return (
          <button
            type="button"
            key={category}
            onClick={() => onSelect(category)}
            aria-pressed={active}
            className={`rounded-full px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
              active
                ? "bg-violet-700 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-violet-100 hover:text-violet-800"
            }`}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}

export function GameCard({ game }: { game: HomeGame }) {
  const [imageSrc, setImageSrc] = useState(game.imageUrl || game.cover);

  return (
    <Link
      href={`/game/${game.slug}`}
      className="group card overflow-hidden transition duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-950/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <Image
          src={imageSrc}
          alt={`Cover game ${game.name}`}
          fill
          sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
          loading="lazy"
          unoptimized
          onError={() => setImageSrc(game.cover)}
          className="object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        {game.badge ? (
          <span className="absolute left-3 top-3 rounded-full bg-violet-700 px-2.5 py-1 text-xs font-extrabold text-white shadow-sm">
            {game.badge}
          </span>
        ) : null}
        <span className="absolute bottom-3 left-3 rounded-full bg-slate-950/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
          {game.categoryName}
        </span>
      </div>
      <div className="p-3.5 sm:p-4">
        <h3 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">{game.name}</h3>
        <p className="mt-1 truncate text-sm text-slate-600">{game.publisher ?? "Game favorit"}</p>
        <p className="mt-3 text-sm font-bold text-violet-800">
          {game.startingPrice === null
            ? "Nominal belum tersedia"
            : `Mulai ${formatMoney(String(game.startingPrice))}`}
        </p>
        <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-violet-800">
          Lihat game <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

function GameSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden="true">
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-2 p-4">
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-4 w-1/2" />
      </div>
    </div>
  );
}

type GameGridProps = {
  games: HomeGame[];
  loading: boolean;
  error: boolean;
  hasFilters: boolean;
  onReset: () => void;
};

export function GameGrid({ games, loading, error, hasFilters, onReset }: GameGridProps) {
  return (
    <section id="games" className="scroll-mt-24 bg-white">
      <div className="page-shell section-space">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="eyebrow"><Gamepad2 className="size-4" aria-hidden="true" /> Katalog</span>
            <h2 className="section-title mt-3">Game populer</h2>
            <p className="mt-2 text-sm text-slate-600">Pilih game untuk melihat nominal top up yang tersedia.</p>
          </div>
          {!loading && !error ? (
            <p className="text-sm font-semibold text-slate-600">{games.length} game ditampilkan</p>
          ) : null}
        </div>

        {error ? (
          <div className="card mt-8 grid place-items-center px-6 py-12 text-center">
            <CircleHelp className="size-9 text-rose-600" aria-hidden="true" />
            <h3 className="mt-4 font-bold text-slate-900">Katalog belum dapat dimuat</h3>
            <p className="mt-2 max-w-md text-sm text-slate-600">Periksa koneksi lalu muat ulang halaman.</p>
          </div>
        ) : loading ? (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => <GameSkeleton key={index} />)}
          </div>
        ) : games.length ? (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {games.map((game) => <GameCard game={game} key={game.id} />)}
          </div>
        ) : (
          <div className="card mt-8 grid place-items-center px-6 py-12 text-center">
            <Gamepad2 className="size-10 text-violet-600" aria-hidden="true" />
            <h3 className="mt-4 font-bold text-slate-900">{hasFilters ? "Belum ada game yang cocok" : "Katalog belum tersedia"}</h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
              {hasFilters ? "Coba ubah kategori atau kata kunci pencarian." : "Game akan ditampilkan setelah katalog tersedia."}
            </p>
            {hasFilters ? (
              <button type="button" onClick={onReset} className="btn-primary mt-5">
                Reset pencarian
              </button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

export function PaymentStrip() {
  return (
    <section className="page-shell py-8 sm:py-10" aria-label="Metode pembayaran dan dukungan">
      <div className="card grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900">Metode pembayaran</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {["QRIS", "GoPay", "OVO", "DANA", "Transfer bank"].map((method) => (
              <span className="rounded-full bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700" key={method}>
                {method}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-violet-50 px-4 py-3 text-violet-900">
          <Headphones className="size-5 shrink-0 text-violet-700" aria-hidden="true" />
          <div>
            <p className="text-sm font-extrabold">CS 24 jam</p>
            <p className="text-sm text-slate-700">Siap membantu Anda</p>
          </div>
          <CreditCard className="ml-1 size-5 text-violet-600" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

export function FeatureCards() {
  const features = [
    { icon: <Zap className="size-5" aria-hidden="true" />, title: "Proses ringkas", body: "Alur top up jelas, dari pemilihan nominal hingga konfirmasi pesanan.", color: "bg-violet-100 text-violet-800" },
    { icon: <ShieldCheck className="size-5" aria-hidden="true" />, title: "Transaksi terkendali", body: "Produk, harga, dan status pesanan diperiksa kembali di server.", color: "bg-blue-100 text-blue-800" },
    { icon: <BadgeCheck className="size-5" aria-hidden="true" />, title: "Riwayat terpusat", body: "Pesanan tersimpan dan dapat dipantau dari satu tempat.", color: "bg-cyan-100 text-cyan-800" },
  ];

  return (
    <section className="page-shell py-8 sm:py-12">
      <div className="grid gap-4 md:grid-cols-3 md:gap-5">
        {features.map((feature) => (
          <article className="card p-5 sm:p-6" key={feature.title}>
            <span className={`grid size-11 place-items-center rounded-2xl ${feature.color}`}>{feature.icon}</span>
            <h2 className="mt-4 font-extrabold text-slate-900">{feature.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{feature.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function FaqSection() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const faqs = [
    ["Bagaimana cara top up game?", "Pilih game dan nominal, isi data pemain, lalu konfirmasi pesanan. Harga akan divalidasi kembali oleh server."],
    ["Apakah harga di halaman selalu final?", "Harga katalog merupakan informasi awal. Sistem memvalidasi produk aktif dan total pesanan sebelum pesanan dibuat."],
    ["Bagaimana cara mengecek pesanan?", "Buka Cek pesanan untuk memantau status pesanan yang telah dibuat."],
  ];

  return (
    <section className="bg-violet-50/70">
      <div className="page-shell section-space">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow"><CircleHelp className="size-4" aria-hidden="true" /> Bantuan</span>
          <h2 className="section-title mt-3">Pertanyaan yang sering ditanyakan</h2>
        </div>
        <div className="mx-auto mt-8 max-w-2xl overflow-hidden rounded-2xl border border-violet-100 bg-white">
          {faqs.map(([question, answer], index) => {
            const isOpen = openFaq === index;
            return (
              <div className="border-b border-slate-100 last:border-0" key={question}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${index}`}
                  className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left text-sm font-bold text-slate-800"
                >
                  <span>{question}</span>
                  <ChevronDown className={`size-4 shrink-0 text-violet-700 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                {isOpen ? <p id={`faq-answer-${index}`} className="px-5 pb-5 text-sm leading-6 text-slate-600">{answer}</p> : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
