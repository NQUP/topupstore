"use client";
import { useState } from "react";
import { adminRequest, formatAdminMoney, getAdminErrorMessage } from "@/lib/admin/client";
import { useAdminList } from "./use-admin-list";
import { AdminNotice, AdminPagination, AdminModal } from "./admin-shared";
import { statusClass, statusLabel } from "@/components/orders/orders-client";

type AdminOrder = {
  id: string; orderNumber: string; email: string | null; phone: string | null;
  totalAmount: string; currency: string; status: string; createdAt: string; paidAt: string | null;
  items: { id: string; gameName: string; productName: string; customerInput: Record<string, unknown> }[];
  payments: { id: string; status: string; amount: string; providerReference: string | null; reviewRequired: boolean; paymentMethod: { name: string } }[];
};
export default function AdminOrders() {
  const { items, pagination, page, loading, error, refresh, changePage } = useAdminList<AdminOrder>("/api/admin/orders", "orders");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const selected = items.find(item => item.id === selectedId);
  async function update(id: string, action: "fulfill" | "reconcile") {
    setBusy(true); setNotice(null);
    try {
      const result = await adminRequest<{ status: string }>(`/api/admin/orders/${id}/${action}`, { method: "POST", ...(action === "fulfill" ? { body: JSON.stringify({ reference }) } : {}) });
      setNotice({ text: `Status: ${statusLabel(result.status)}`, error: false });
      setReference(""); setConfirmed(false); refresh();
    } catch (err) { setNotice({ text: getAdminErrorMessage(err), error: true }); }
    finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap justify-between items-center gap-3">
      <div><h2 className="text-2xl font-black text-slate-950">Pesanan & pembayaran</h2><p className="mt-1 text-sm text-slate-600">Verifikasi status melalui Midtrans dan catat pengiriman yang telah dilakukan.</p></div>
      <button className="btn-secondary" onClick={refresh} disabled={loading}>Muat ulang</button>
    </div>
    {error && <AdminNotice>{error}</AdminNotice>}
    {notice && !selected && <AdminNotice tone={notice.error ? "error" : "success"}>{notice.text}</AdminNotice>}
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr>{["Pesanan", "Pelanggan", "Total", "Status", "Pembayaran", "Aksi"].map(x => <th key={x} className="px-4 py-4 font-semibold">{x}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">{items.map(order => <tr key={order.id}>
            <td className="px-4 py-4"><p className="font-mono font-bold">{order.orderNumber}</p><p className="mt-1 text-xs text-slate-500">{order.items[0]?.productName}</p></td>
            <td className="px-4 py-4">{order.email ?? "—"}</td><td className="px-4 py-4 font-bold">{order.currency === "IDR" ? formatAdminMoney(order.totalAmount) : `${order.currency} ${order.totalAmount}`}</td>
            <td className="px-4 py-4"><span className={`status-pill ${statusClass(order.status)}`}>{statusLabel(order.status)}</span></td>
            <td className="px-4 py-4">{order.payments.some(p=>p.reviewRequired) ? <span className="font-bold text-rose-700">Perlu pemeriksaan</span> : order.payments[0]?.status ?? "Belum ada"}</td>
            <td className="px-4 py-4"><button className="btn-secondary" onClick={() => { setSelectedId(order.id); setConfirmed(false); setReference(""); setNotice(null); }}>Detail</button></td>
          </tr>)}</tbody>
        </table>
        {!items.length && <p className="p-8 text-center text-slate-500">{loading ? "Memuat pesanan…" : "Belum ada pesanan."}</p>}
      </div>
      <AdminPagination page={page} totalPages={pagination.totalPages} total={pagination.total} onPageChange={changePage} />
    </div>
    {selected && <AdminModal title={selected.orderNumber} onClose={() => !busy && setSelectedId(null)}>
      <div className="space-y-4 p-5 text-sm">
        {notice && <AdminNotice tone={notice.error ? "error" : "success"}>{notice.text}</AdminNotice>}
        <p>Status: <strong>{statusLabel(selected.status)}</strong> · {selected.email ?? "—"}</p>
        {selected.items.map(item => <div key={item.id} className="rounded-xl border p-4"><p className="font-bold">{item.gameName} — {item.productName}</p>
          {Object.entries(item.customerInput).map(([key,value]) => <p className="mt-1 break-all" key={key}>{key}: {typeof value === "string" ? value : JSON.stringify(value)}</p>)}
        </div>)}
        {selected.payments.map(p => <div key={p.id} className="rounded-xl bg-slate-50 p-4"><p className="font-bold">{p.paymentMethod.name}: {p.status}</p><p className="text-xs break-all">{p.providerReference ?? "Belum memiliki referensi provider"}</p>{p.reviewRequired && <p className="text-rose-600">Perlu pemeriksaan refund/chargeback.</p>}</div>)}
        {!!selected.payments.length && <button disabled={busy} className="btn-secondary" onClick={() => update(selected.id, "reconcile")}>Verifikasi ulang Midtrans</button>}
        {selected.status === "PROCESSING" && selected.paidAt && selected.payments.some(p => p.status === "PAID") && !selected.payments.some(p=>p.reviewRequired) && <div className="rounded-xl border border-violet-200 p-4 space-y-3">
          <h3 className="font-bold">Pengiriman manual</h3><p>Isi referensi hanya setelah top up benar-benar diterima pemain.</p>
          <label className="block font-semibold">Referensi pengiriman<input className="input-base mt-2" maxLength={191} value={reference} onChange={e => setReference(e.target.value)} /></label>
          <label className="flex items-start gap-2"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} /> Saya telah melakukan pengiriman top up.</label>
          <button disabled={busy || !confirmed || reference.trim().length < 4} className="btn-primary" onClick={() => update(selected.id, "fulfill")}>Tandai selesai</button>
        </div>}
      </div>
    </AdminModal>}
  </div>;
}
