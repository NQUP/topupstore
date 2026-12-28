import { requireAdminPage } from "@/lib/auth/require-admin";
export default async function Page() {
  await requireAdminPage("/admin/settings");
  const enabled = process.env.MIDTRANS_ENABLED === "true";
  const ready = !!(process.env.MIDTRANS_SERVER_KEY && process.env.MIDTRANS_SIGNATURE_SECRET && process.env.APP_URL);
  return <div className="space-y-4"><h2 className="text-2xl font-black">Pengaturan integrasi</h2>
    <div className="card p-5 space-y-3"><h3 className="font-bold">Midtrans Snap</h3><dl className="grid gap-3 sm:grid-cols-2 text-sm"><div><dt className="text-slate-500">Mode</dt><dd className="font-semibold">{process.env.MIDTRANS_ENV === "production" ? "Production" : "Sandbox"}</dd></div><div><dt className="text-slate-500">Status</dt><dd className="font-semibold">{enabled && ready ? "Dikonfigurasi (belum tentu terverifikasi)" : "Belum aktif / konfigurasi belum lengkap"}</dd></div></dl><p className="text-sm text-slate-600">Konfigurasi rahasia diatur lewat environment server, tidak ditampilkan di dashboard.</p></div>
    <div className="card p-5"><h3 className="font-bold">Supplier</h3><p className="mt-2 text-sm text-slate-600">Mode pengiriman manual. Integrasi otomatis belum aktif.</p></div></div>;
}
