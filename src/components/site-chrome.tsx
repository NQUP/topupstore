"use client";

import Link from "next/link";
import {
  Gamepad2,
  Headphones,
  Menu,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { getCurrentUser, logout, type CurrentUser } from "@/lib/client-api";

export function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5"
      aria-label="TopupStore home"
    >
      <span className="grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-500/20 transition-transform group-hover:-rotate-6">
        <Gamepad2 className="size-5" strokeWidth={2.4} />
      </span>
      <span
        className={`text-xl font-black tracking-tight ${inverse ? "text-white" : "text-slate-950"}`}
      >
        Topup
        <span className={inverse ? "text-violet-300" : "text-violet-600"}>
          Store
        </span>
      </span>
    </Link>
  );
}

const navItems = [
  { href: "/", label: "Beranda", match: (p: string) => p === "/" },
  {
    href: "/#games",
    label: "Top Up Game",
    match: (p: string) => p.startsWith("/games"),
  },
  {
    href: "/check-order",
    label: "Cek Pesanan",
    match: (p: string) => p.startsWith("/check-order"),
  },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null));
  }, [pathname]);

  async function handleLogout() {
    await logout();
    setUser(null);
    setMenuOpen(false);
    router.push("/");
  }

  if (pathname.startsWith("/admin")) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="page-shell flex h-18 items-center justify-between gap-4">
        <BrandMark />
        <nav
          className="hidden items-center gap-7 text-sm font-semibold lg:flex"
          aria-label="Main navigation"
        >
          {navItems.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`transition hover:text-violet-700 ${active ? "text-violet-700" : "text-slate-600"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-3 sm:flex">
          <Link href="/#games" className="icon-button" aria-label="Cari game">
            <Search className="size-4" />
          </Link>
          {user ? (
            <>
              <Link
                href="/orders"
                className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Pesanan Saya
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary px-4 py-2 text-sm"
              >
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Masuk
              </Link>
              <Link href="/register" className="btn-primary px-4 py-2 text-sm">
                Daftar
              </Link>
            </>
          )}
        </div>
        <button
          type="button"
          className="icon-button sm:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label="Buka menu"
        >
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      {menuOpen ? (
        <div className="border-t border-slate-100 bg-white px-5 py-4 shadow-xl sm:hidden">
          <nav className="page-shell grid gap-1 text-sm font-semibold text-slate-700">
            {navItems.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`mobile-nav-link ${active ? "bg-violet-50 text-violet-700" : ""}`}
                >
                  {item.label}
                </Link>
              );
            })}
            {user ? (
              <>
                <Link
                  href="/orders"
                  onClick={() => setMenuOpen(false)}
                  className="mobile-nav-link"
                >
                  Pesanan Saya
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mobile-nav-link text-left"
                >
                  Keluar
                </button>
              </>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="btn-secondary justify-center py-2.5 text-center"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="btn-primary justify-center py-2.5 text-center"
                >
                  Daftar
                </Link>
              </div>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="page-shell grid gap-10 py-12 md:grid-cols-[1.2fr_.8fr_.8fr]">
        <div>
          <BrandMark inverse />
          <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
            Top up game aman, ringkas, dan transparan. Harga serta status
            pesanan selalu dikonfirmasi melalui sistem kami.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-bold text-white">Bantuan</h2>
          <div className="mt-4 grid gap-3 text-sm">
            <Link href="/check-order" className="hover:text-white">
              Cek pesanan
            </Link>
            <a
              href="mailto:support@topupstore.local"
              className="hover:text-white"
            >
              Hubungi dukungan
            </a>
          </div>
        </div>
        <div>
          <h2 className="text-sm font-bold text-white">
            Belanja dengan tenang
          </h2>
          <div className="mt-4 grid gap-3 text-sm text-slate-400">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="size-4 text-violet-400" /> Harga
              terverifikasi server
            </span>
            <span className="inline-flex items-center gap-2">
              <Headphones className="size-4 text-violet-400" /> Bantuan saat
              diperlukan
            </span>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="page-shell py-5 text-xs text-slate-500">
          © TopupStore. Semua nama game adalah milik pemegang haknya
          masing-masing.
        </div>
      </div>
    </footer>
  );
}