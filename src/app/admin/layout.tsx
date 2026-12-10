import type { ReactNode } from "react";
import { Suspense } from "react";

import AdminShell from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/lib/auth/require-admin";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminLayoutFallback />}>
      <AuthorizedAdminLayout>{children}</AuthorizedAdminLayout>
    </Suspense>
  );
}

async function AuthorizedAdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdminPage();
  return <AdminShell email={admin.email}>{children}</AdminShell>;
}

function AdminLayoutFallback() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
      <p className="text-sm font-semibold text-slate-600">Memuat dashboard…</p>
    </main>
  );
}
