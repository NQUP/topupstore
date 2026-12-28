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
  ClipboardList,
  Users,
  History,
  Truck,
  Settings,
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
  { href: "/admin/orders", label: "Pesanan & Pembayaran", icon: ClipboardList },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/suppliers", label: "Supplier", icon: Truck },
  { href: "/admin/audit-logs", label: "Audit log", icon: History },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings },
];

export default function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const currentPage = navigation.find((item) => item.href === pathname)?.label ?? "Admin";
  const initials = email.slice(0, 1).toUpperCase();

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
        <div className="flex items-center gap-3 px-5 py-6">
          <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 text-white shadow-lg shadow-violet-950/40">
            <Boxes className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-black tracking-tight text-white">TopupStore</p>
            <p className="text-xs font-semibold tracking-wide text-slate-400">ADMIN PANEL</p>
          </div>
        </div>
        <div className="px-5 pb-2 pt-5 text-xs font-extrabold uppercase tracking-[.14em] text-slate-500">
          Menu utama
        </div>
        <nav className="grid gap-1.5 px-3 overflow-y-auto" aria-label="Navigasi admin">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
            return (
              <Link
                href={href}
                key={href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${
                  active
                    ? "bg-gradient-to-r from-violet-600 to-violet-500 text-white shadow-lg shadow-violet-950/30"
                    : "text-slate-300 hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon className={`size-4 ${active ? "text-white" : "text-slate-400 group-hover:text-violet-200"}`} aria-hidden="true" />
                {label}
                {active ? <ChevronRight className="ml-auto size-4" aria-hidden="true" /> : null}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-500/20 text-sm font-black text-violet-200">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-400">Administrator</p>
              <p className="truncate text-sm font-bold text-white" title={email}>{email}</p>
            </div>
          </div>
          {logoutError ? <p role="alert" className="mt-2 px-2 text-sm text-rose-300">{logoutError}</p> : null}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-slate-300 transition hover:bg-rose-500/10 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
          >
            <LogOut className="size-4" aria-hidden="true" /> Keluar
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,.07),transparent_35%),#f5f6fa] lg:flex">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-white/10 bg-slate-950 lg:flex">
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
          <aside className="relative z-10 flex h-full w-[min(18rem,85vw)] flex-col border-r border-white/10 bg-slate-950 shadow-2xl">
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
        <header className="sticky top-0 z-20 flex min-h-[4.5rem] items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7">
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
              <p className="text-[11px] font-extrabold uppercase tracking-[.16em] text-violet-700">Workspace / Admin</p>
              <h1 className="truncate text-base font-black text-slate-950 sm:text-lg">{currentPage}</h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 shadow-sm">
            <span className="grid size-8 place-items-center rounded-full bg-violet-100 text-xs font-black text-violet-800" aria-hidden="true">
              {initials}
            </span>
            <span className="hidden max-w-48 truncate text-sm font-semibold text-slate-700 sm:block" title={email}>
              {email}
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
