"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  ChevronRight,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Tag,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { logout } from "@/lib/client-api";
import { getAdminErrorMessage } from "@/lib/admin/client";

const navigation = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/categories", label: "Kategori", icon: Tag },
  { href: "/admin/games", label: "Game", icon: Gamepad2 },
  { href: "/admin/products", label: "Produk", icon: Package },
];

export default function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const currentPage = navigation.find((item) => item.href === pathname)?.label ?? "Admin";

  async function handleLogout() {
    setLogoutError(null);
    try {
      const response = await logout();
      if (!response.ok) throw new Error("Tidak dapat mengakhiri sesi.");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(getAdminErrorMessage(error));
    }
  }

  function renderNavigation() {
    return (
      <>
        <div className="flex items-center gap-3 px-5 py-5">
          <span className="grid size-10 place-items-center rounded-xl bg-violet-600 text-white">
            <Boxes className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-black tracking-tight text-white">TopupStore</p>
            <p className="text-sm text-slate-400">Admin panel</p>
          </div>
        </div>
        <nav className="mt-4 grid gap-1 px-3" aria-label="Navigasi admin">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
            return (
              <Link
                href={href}
                key={href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${
                  active
                    ? "bg-violet-600 text-white shadow-lg shadow-violet-950/30"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
                {active ? <ChevronRight className="ml-auto size-4" aria-hidden="true" /> : null}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-slate-800 p-4">
          <p className="truncate px-2 text-sm text-slate-300" title={email}>{email}</p>
          {logoutError ? <p role="alert" className="mt-2 px-2 text-sm text-rose-300">{logoutError}</p> : null}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
          >
            <LogOut className="size-4" aria-hidden="true" /> Keluar
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-full bg-slate-100 lg:flex">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col bg-slate-950 lg:flex">
        {renderNavigation()}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup navigasi admin"
          />
          <aside className="relative z-10 flex h-full w-[min(18rem,85vw)] flex-col bg-slate-950 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-5 rounded-lg p-2 text-slate-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-violet-300"
              aria-label="Tutup menu"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            {renderNavigation()}
          </aside>
        </div>
      ) : null}

      <div className="min-w-0 flex-1 lg:ml-72">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-violet-600 lg:hidden"
              aria-label="Buka navigasi admin"
              aria-expanded={mobileOpen}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-sm text-slate-600">Administrator</p>
              <h1 className="truncate font-extrabold text-slate-950">{currentPage}</h1>
            </div>
          </div>
          <div className="hidden max-w-[45%] truncate rounded-full bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-900 sm:block" title={email}>
            {email}
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] p-4 sm:p-7">{children}</main>
      </div>
    </div>
  );
}
