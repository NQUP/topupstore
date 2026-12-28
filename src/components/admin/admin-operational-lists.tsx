"use client";
import { useState } from "react";
import { adminRequest, getAdminErrorMessage } from "@/lib/admin/client";
import { AdminNotice, AdminPagination } from "./admin-shared";
import { useAdminList } from "./use-admin-list";

type User = { id: string; email: string; role: string; status: string; createdAt: string };
type Audit = { id: string; action: string; entityType: string; entityId: string | null; createdAt: string; user: { email: string } | null; afterData: unknown };
type Supplier = { id: string; name: string; code: string; status: string; _count: { products: number } };

export function AdminUsers({ viewerId }: { viewerId: string }) {
  const list = useAdminList<User>("/api/admin/users", "users");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  async function save(user: User) {
    const role = draft[user.id];
    if (!role || role === user.role || busy) return;
    if (!window.confirm(`Ubah role ${user.email} menjadi ${role}?`)) return;
    setBusy(user.id); setNotice(null);
    try {
      await adminRequest(`/api/admin/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ role }) });
      setDraft(old => { const next = { ...old }; delete next[user.id]; return next; }); list.refresh();
      setNotice({ text: "Role pengguna diperbarui.", error: false });
    } catch (error) { setNotice({ text: getAdminErrorMessage(error), error: true }); }
    finally { setBusy(null); }
  }
  return <div className="space-y-4"><h2 className="text-2xl font-black">Pengguna</h2>
    {list.error && <AdminNotice>{list.error}</AdminNotice>}
    {notice && <AdminNotice tone={notice.error ? "error" : "success"}>{notice.text}</AdminNotice>}
    <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-slate-50"><tr>{["Email","Status","Role","Aksi"].map(s=><th className="p-4" key={s}>{s}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">
      {list.items.map(user=><tr key={user.id}><td className="p-4">{user.email}</td><td className="p-4">{user.status}</td><td className="p-4"><select className="input-base min-w-32" disabled={busy!==null||user.id===viewerId} value={draft[user.id]??user.role} onChange={e=>setDraft({...draft,[user.id]:e.target.value})}>{["CUSTOMER","ADMIN","SUPPORT","FINANCE"].map(role=><option key={role}>{role}</option>)}</select></td><td className="p-4"><button className="btn-secondary" disabled={busy!==null||user.id===viewerId||!draft[user.id]||draft[user.id]===user.role} onClick={()=>save(user)}>Simpan</button></td></tr>)}
    </tbody></table>{!list.items.length&&<p className="p-6 text-slate-500">{list.loading?"Memuat…":"Tidak ada pengguna."}</p>}</div><AdminPagination page={list.page} totalPages={list.pagination.totalPages} total={list.pagination.total} onPageChange={list.changePage}/></div>
  </div>;
}

export function AdminAuditLogs() {
  const list = useAdminList<Audit>("/api/admin/audit-logs","auditLogs");
  return <div className="space-y-4"><div className="flex justify-between gap-3"><h2 className="text-2xl font-black">Audit log</h2><button onClick={list.refresh} disabled={list.loading} className="btn-secondary">Muat ulang</button></div>{list.error&&<AdminNotice>{list.error}</AdminNotice>}
    <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-slate-50"><tr>{["Waktu","Aksi","Entitas","Aktor","Perubahan"].map(s=><th key={s} className="p-4">{s}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{list.items.map(log=><tr key={log.id}><td className="p-4 whitespace-nowrap">{new Date(log.createdAt).toLocaleString("id-ID")}</td><td className="p-4 font-semibold">{log.action}</td><td className="p-4">{log.entityType}<p className="text-xs text-slate-500">{log.entityId}</p></td><td className="p-4">{log.user?.email??"Sistem"}</td><td className="p-4 max-w-xs break-all">{log.afterData ? JSON.stringify(log.afterData) : "—"}</td></tr>)}</tbody></table>{!list.items.length&&<p className="p-6 text-slate-500">{list.loading?"Memuat…":"Tidak ada log."}</p>}</div><AdminPagination page={list.page} totalPages={list.pagination.totalPages} total={list.pagination.total} onPageChange={list.changePage}/></div>
  </div>;
}

export function AdminSuppliers() {
  const list = useAdminList<Supplier>("/api/admin/suppliers","suppliers");
  return <div className="space-y-4"><h2 className="text-2xl font-black">Supplier</h2><p className="text-sm text-slate-600">Belum ada integrasi supplier otomatis. Pesanan terbayar diproses secara manual dari menu Pesanan &amp; Pembayaran.</p>{list.error&&<AdminNotice>{list.error}</AdminNotice>}
    <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-slate-50"><tr>{["Nama supplier","Kode","Status","Produk terpetakan"].map(s=><th key={s} className="p-4">{s}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{list.items.map(s=><tr key={s.id}><td className="p-4 font-bold">{s.name}</td><td className="p-4">{s.code}</td><td className="p-4">{s.status}</td><td className="p-4">{s._count.products}</td></tr>)}</tbody></table>{!list.items.length&&<p className="p-6 text-slate-500">{list.loading?"Memuat…":"Supplier belum dikonfigurasi."}</p>}</div><AdminPagination page={list.page} totalPages={list.pagination.totalPages} total={list.pagination.total} onPageChange={list.changePage}/></div>
  </div>;
}
