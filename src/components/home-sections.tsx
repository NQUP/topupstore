"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown, CircleHelp, Gamepad2 } from "lucide-react";

import { formatMoney } from "@/lib/client-api";
import {
  HOME_CATEGORIES,
  type HomeCategory,
  type HomeGame,
} from "@/lib/home-catalog";

export function HeroSection() {
  return (
    <section className="border-b border-slate-200 bg-slate-50">
      <div className="page-shell flex flex-wrap items-center justify-between gap-5 py-8 sm:py-10">
        <div className="max-w-xl">
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Top up game
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
            Pilih game, isi ID, bayar, selesai. Status pesanan bisa dicek kapan
            saja dengan kode pesanan.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="#games" className="btn-primary">
            Pilih game
          </Link>
          <Link
            href="/check-order"
            className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-200/60"
          >
            Cek pesanan
          </Link>
        </div>
      </div>
    </section>
  );
}

type CategoryChipsProps = {
  activeCategory: HomeCategory | "Semua";
  onSelect: (category: HomeCategory | "Semua") => void;
};

export function CategoryChips({
  activeCategory,
  onSelect,
}: CategoryChipsProps) {
  const categories: Array<HomeCategory | "Semua"> = [
    "Semua",
    ...HOME_CATEGORIES,
  ];
  return (
    <div
      className="mt-5 flex flex-wrap gap-2"
      role="group"
      aria-label="Filter kategori game"
    >
      {categories.map((category) => {
        const active = activeCategory === category;
        return (
          <button
            type="button"
            key={category}
            onClick={() => onSelect(category)}
            aria-pressed={active}
            className={`rounded-lg px-3.5 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${
              active
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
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
      className="group block overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600"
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
          <span className="absolute left-2 top-2 rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
            {game.badge}
          </span>
        ) : null}
      </div>
      <div className="p-3 sm:p-3.5">
        <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">
          {game.name}
        </h3>
        <p className="mt-0.5 truncate text-xs text-slate-500 sm:text-sm">
          {game.publisher ?? game.categoryName}
        </p>
        <p className="mt-2.5 text-sm font-semibold text-slate-900">
          {game.startingPrice === null
            ? "Nominal belum tersedia"
            : `Mulai ${formatMoney(String(game.startingPrice))}`}
        </p>
      </div>
    </Link>
  );
}

function GameSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-xl border border-slate-200 bg-white"
      aria-hidden="true"
    >
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-2 p-3.5">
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

export function GameGrid({
  games,
  loading,
  error,
  hasFilters,
  onReset,
}: GameGridProps) {
  return (
    <section id="games" className="scroll-mt-24 bg-white">
      <div className="page-shell py-8 sm:py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
            Pilih game
          </h2>
          {!loading && !error ? (
            <p className="text-sm text-slate-500">{games.length} game</p>
          ) : null}
        </div>

        {error ? (
          <div className="mt-6 rounded-xl border border-slate-200 px-6 py-12 text-center">
            <CircleHelp
              className="mx-auto size-8 text-rose-600"
              aria-hidden="true"
            />
            <h3 className="mt-3 font-bold text-slate-900">
              Katalog belum dapat dimuat
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
              Periksa koneksi lalu muat ulang halaman.
            </p>
          </div>
        ) : loading ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <GameSkeleton key={index} />
            ))}
          </div>
        ) : games.length ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {games.map((game) => (
              <GameCard game={game} key={game.id} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-slate-200 px-6 py-12 text-center">
            <Gamepad2
              className="mx-auto size-8 text-slate-400"
              aria-hidden="true"
            />
            <h3 className="mt-3 font-bold text-slate-900">
              {hasFilters ? "Game tidak ditemukan" : "Katalog belum tersedia"}
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">
              {hasFilters
                ? "Coba kategori lain atau kata kunci yang berbeda."
                : "Game akan muncul di sini setelah katalog diisi."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={onReset}
                className="btn-primary mt-5"
              >
                Reset pencarian
              </button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Daftar metode pembayaran. Ganti teks dengan logo asli (mis. file SVG di
 * /public/payments/qris.svg) dan render lewat <Image> kalau sudah tersedia.
 */
const PAYMENT_METHODS = ["QRIS", "GoPay", "OVO", "DANA", "Transfer bank"];

export function PaymentStrip() {
  return (
    <section
      className="page-shell border-t border-slate-200 py-6"
      aria-label="Metode pembayaran"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="font-bold text-slate-900">Bayar dengan</span>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-slate-600">
          {PAYMENT_METHODS.map((method) => (
            <li key={method}>{method}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * Nama export dipertahankan supaya import di page tidak rusak.
 * Isinya sekarang hanya satu baris ringkas, bukan tiga kartu fitur.
 */
export function FeatureCards() {
  return (
    <section className="page-shell pb-8" aria-label="Cara top up">
      <p className="text-sm leading-6 text-slate-600">
        <span className="font-bold text-slate-900">Cara top up:</span> pilih
        game, pilih nominal, isi ID pemain, lalu bayar. Harga dan produk dicek
        ulang oleh server sebelum pesanan dibuat.
      </p>
    </section>
  );
}

const FAQS: Array<[string, string]> = [
  [
    "Berapa lama top up masuk?",
    "Setelah pembayaran terkonfirmasi, pesanan diproses oleh sistem. Pantau statusnya di halaman Cek pesanan memakai kode pesanan.",
  ],
  [
    "Salah input ID game, bagaimana?",
    "Periksa kembali ID sebelum membayar. Jika sudah terlanjur, segera hubungi dukungan dengan menyertakan kode pesanan.",
  ],
  [
    "Sudah bayar tapi belum masuk?",
    "Cek status di halaman Cek pesanan. Kalau masih tertunda, hubungi dukungan dengan kode pesanan dan bukti pembayaran.",
  ],
  [
    "Apakah harga di katalog sudah final?",
    "Harga di katalog adalah informasi awal. Total akhir dihitung dan divalidasi server saat pesanan dibuat.",
  ],
];

export function FaqSection() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <section className="border-t border-slate-200 bg-slate-50">
      <div className="page-shell py-10 sm:py-12">
        <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
          Pertanyaan umum
        </h2>
        <div className="mt-6 max-w-2xl divide-y divide-slate-200 border-y border-slate-200">
          {FAQS.map(([question, answer], index) => {
            const isOpen = openFaq === index;
            return (
              <div key={question}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${index}`}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-bold text-slate-900"
                >
                  <span>{question}</span>
                  <ChevronDown
                    className={`size-4 shrink-0 text-slate-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen ? (
                  <p
                    id={`faq-answer-${index}`}
                    className="pb-4 text-sm leading-6 text-slate-600"
                  >
                    {answer}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
        <p className="mt-5 text-sm text-slate-600">
          Masih bingung?{" "}
          <Link
            href="/check-order"
            className="font-bold text-violet-700 hover:underline"
          >
            Cek pesanan
          </Link>{" "}
          atau hubungi dukungan.
        </p>
      </div>
    </section>
  );
}
