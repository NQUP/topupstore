"use client";

import { Pencil, Power, Search, Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import {
  AdminModal,
  AdminNotice,
  AdminPageHeading,
  AdminPagination,
  AdminStatus,
  AdminTableState,
  adminInputClass,
} from "@/components/admin/admin-shared";
import { useAdminList } from "@/components/admin/use-admin-list";
import {
  adminRequest,
  formatAdminMoney,
  getAdminErrorMessage,
  type AdminGame,
  type AdminProduct,
} from "@/lib/admin/client";

type ProductForm = {
  gameId: string;
  sku: string;
  name: string;
  denomination: string;
  faceValue: string;
  costPrice: string;
  sellingPrice: string;
  description: string;
  currency: string;
  status: AdminProduct["status"];
  sortOrder: string;
};

const emptyForm = (): ProductForm => ({
  gameId: "",
  sku: "",
  name: "",
  denomination: "",
  faceValue: "",
  costPrice: "",
  sellingPrice: "",
  description: "",
  currency: "IDR",
  status: "ACTIVE",
  sortOrder: "0",
});

export function ProductsManager() {
  const list = useAdminList<AdminProduct>("/api/admin/products", "products");
  const gameList = useAdminList<AdminGame>("/api/admin/games", "games");
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [gameFilter, setGameFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const products = useMemo(() => list.items.filter((product) => {
    const matchesText = `${product.name} ${product.sku} ${product.game.name} ${product.denomination ?? ""}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesGame = gameFilter === "all" || product.gameId === gameFilter;
    const matchesStatus = statusFilter === "all" || product.status === statusFilter;
    return matchesText && matchesGame && matchesStatus;
  }), [gameFilter, list.items, query, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm(), gameId: gameList.items[0]?.id ?? "" });
    setActionError(null);
    setModalOpen(true);
  }

  function openEdit(product: AdminProduct) {
    setEditing(product);
    setForm({
      gameId: product.gameId,
      sku: product.sku,
      name: product.name,
      denomination: product.denomination ?? "",
      faceValue: product.faceValue,
      costPrice: product.costPrice ?? "",
      sellingPrice: product.sellingPrice,
      description: product.description ?? "",
      currency: product.currency.trim() || "IDR",
      status: product.status,
      sortOrder: String(product.sortOrder),
    });
    setActionError(null);
    setModalOpen(true);
  }

  function makePayload(status = form.status) {
    return {
      gameId: form.gameId,
      sku: form.sku.trim().toUpperCase(),
      name: form.name.trim(),
      ...(form.denomination.trim() ? { denomination: form.denomination.trim() } : {}),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      currency: form.currency.trim().toUpperCase(),
      faceValue: form.faceValue.trim(),
      costPrice: form.costPrice.trim() || null,
      sellingPrice: form.sellingPrice.trim(),
      status,
      sortOrder: Number(form.sortOrder),
    };
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setActionError(null);
    try {
      await adminRequest(
        editing ? `/api/admin/products/${editing.id}` : "/api/admin/products",
        { method: editing ? "PATCH" : "POST", body: JSON.stringify(makePayload()) },
      );
      setModalOpen(false);
      setSuccess(editing ? "Produk berhasil diperbarui." : "Produk berhasil ditambahkan.");
      list.refresh();
    } catch (caught) {
      setActionError(getAdminErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function toggleProduct(product: AdminProduct) {
    setActionError(null);
    setSuccess(null);
    try {
      const nextStatus = product.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await adminRequest(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          gameId: product.gameId,
          sku: product.sku,
          name: product.name,
          ...(product.denomination ? { denomination: product.denomination } : {}),
          currency: product.currency.trim(),
          faceValue: product.faceValue,
          costPrice: product.costPrice,
          sellingPrice: product.sellingPrice,
          status: nextStatus,
          sortOrder: product.sortOrder,
        }),
      });
      setSuccess(`Produk ${nextStatus === "ACTIVE" ? "diaktifkan" : "dinonaktifkan"}.`);
      list.refresh();
    } catch (caught) {
      setActionError(getAdminErrorMessage(caught));
    }
  }

  async function deleteProduct(product: AdminProduct) {
    if (!window.confirm(`Hapus produk "${product.name}"?`)) return;
    setActionError(null);
    setSuccess(null);
    try {
      await adminRequest(`/api/admin/products/${product.id}`, { method: "DELETE" });
      setSuccess("Produk berhasil dihapus.");
      list.refresh();
    } catch (caught) {
      setActionError(getAdminErrorMessage(caught));
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeading
        title="Produk"
        description="Atur nominal, harga jual, harga modal internal, dan ketersediaan produk game."
        actionLabel="Tambah produk"
        onAction={openCreate}
      />
      {gameList.error ? <AdminNotice>Data game tidak dapat dimuat: {gameList.error}</AdminNotice> : null}
      {list.error || actionError ? <AdminNotice>{actionError ?? list.error}</AdminNotice> : null}
      {success ? <AdminNotice tone="success">{success}</AdminNotice> : null}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-[1fr_180px_180px]">
          <label className="relative min-w-0">
            <span className="sr-only">Cari produk</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} className={`${adminInputClass} pl-9`} placeholder="Cari produk, SKU, game..." />
          </label>
          <label>
            <span className="sr-only">Filter game</span>
            <select value={gameFilter} onChange={(event) => setGameFilter(event.target.value)} className={adminInputClass}>
              <option value="all">Semua game</option>
              {gameList.items.map((game) => <option value={game.id} key={game.id}>{game.name}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter status produk</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={adminInputClass}>
              <option value="all">Semua status</option>
              <option value="ACTIVE">Aktif</option>
              <option value="INACTIVE">Nonaktif</option>
              <option value="OUT_OF_STOCK">Habis</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-extrabold uppercase tracking-wide text-slate-600">
              <tr><th className="px-4 py-3">Produk</th><th className="px-4 py-3">Game</th><th className="px-4 py-3">Nominal</th><th className="px-4 py-3">Harga jual</th><th className="px-4 py-3">Harga modal (admin)</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Aksi</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.error ? (
                <AdminTableState colSpan={7}>Data produk tidak dapat dimuat.</AdminTableState>
              ) : list.loading ? (
                <AdminTableState colSpan={7}>Memuat produk…</AdminTableState>
              ) : products.length ? products.map((product) => (
                <tr key={product.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-4"><p className="font-bold text-slate-900">{product.name}</p><p className="mt-1 text-xs font-semibold text-slate-500">{product.sku}</p></td>
                  <td className="px-4 py-4 text-slate-700">{product.game.name}</td>
                  <td className="px-4 py-4"><p className="font-semibold text-slate-800">{product.denomination ?? "—"}</p><p className="mt-1 text-xs text-slate-600">Nilai {formatAdminMoney(product.faceValue)}</p></td>
                  <td className="px-4 py-4 font-bold text-slate-900">{formatAdminMoney(product.sellingPrice)}</td>
                  <td className="px-4 py-4 font-semibold text-slate-700">{product.costPrice === null ? "—" : formatAdminMoney(product.costPrice)}</td>
                  <td className="px-4 py-4"><AdminStatus active={product.status === "ACTIVE"} label={product.status === "ACTIVE" ? "Aktif" : product.status === "OUT_OF_STOCK" ? "Habis" : product.status === "MAINTENANCE" ? "Maintenance" : "Nonaktif"} /></td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => openEdit(product)} className="rounded-lg p-2 text-slate-600 hover:bg-violet-50 hover:text-violet-800 focus-visible:outline-2 focus-visible:outline-violet-700" aria-label={`Edit ${product.name}`}><Pencil className="size-4" aria-hidden="true" /></button>
                      <button type="button" onClick={() => void toggleProduct(product)} className="rounded-lg p-2 text-slate-600 hover:bg-amber-50 hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-amber-700" aria-label={`${product.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"} ${product.name}`}><Power className="size-4" aria-hidden="true" /></button>
                      <button type="button" onClick={() => void deleteProduct(product)} className="rounded-lg p-2 text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-700" aria-label={`Hapus ${product.name}`}><Trash2 className="size-4" aria-hidden="true" /></button>
                    </div>
                  </td>
                </tr>
              )) : (
                <AdminTableState colSpan={7}>{query || statusFilter !== "all" || gameFilter !== "all" ? "Tidak ada produk yang sesuai filter." : "Belum ada produk. Tambahkan game terlebih dahulu."}</AdminTableState>
              )}
            </tbody>
          </table>
        </div>
        <AdminPagination page={list.page} totalPages={list.pagination.totalPages} total={list.pagination.total} onPageChange={list.changePage} />
      </section>

      {modalOpen ? (
        <AdminModal title={editing ? "Edit produk" : "Tambah produk"} onClose={() => setModalOpen(false)}>
          <form onSubmit={saveProduct} className="grid gap-4">
            {actionError ? <AdminNotice>{actionError}</AdminNotice> : null}
            <label className="grid gap-1.5 text-sm font-bold text-slate-800">Game
              <select required value={form.gameId} onChange={(event) => setForm({ ...form, gameId: event.target.value })} className={adminInputClass}>
                <option value="">Pilih game</option>
                {gameList.items.map((game) => <option value={game.id} key={game.id}>{game.name}{game.status === "ACTIVE" ? "" : " (nonaktif)"}</option>)}
              </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Nama produk
                <input required maxLength={150} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={adminInputClass} />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">SKU
                <input required minLength={2} maxLength={64} pattern="[A-Za-z0-9][A-Za-z0-9_-]+" value={form.sku} onChange={(event) => setForm({ ...form, sku: event.target.value.toUpperCase() })} className={adminInputClass} />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Kategori / nama nominal
                <input maxLength={100} value={form.denomination} onChange={(event) => setForm({ ...form, denomination: event.target.value })} className={adminInputClass} placeholder="contoh: 86 Diamonds" />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Nilai nominal
                <input required type="number" min="0" step="0.01" value={form.faceValue} onChange={(event) => setForm({ ...form, faceValue: event.target.value })} className={adminInputClass} />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Harga jual (IDR)
                <input required type="number" min="0.01" step="0.01" value={form.sellingPrice} onChange={(event) => setForm({ ...form, sellingPrice: event.target.value })} className={adminInputClass} />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Harga modal (khusus admin)
                <input type="number" min="0" step="0.01" value={form.costPrice} onChange={(event) => setForm({ ...form, costPrice: event.target.value })} className={adminInputClass} placeholder="Opsional" />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Mata uang
                <input required minLength={3} maxLength={3} pattern="[A-Za-z]{3}" value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} className={adminInputClass} />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Status
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as ProductForm["status"] })} className={adminInputClass}>
                  <option value="ACTIVE">Aktif</option><option value="INACTIVE">Nonaktif</option><option value="OUT_OF_STOCK">Habis</option><option value="MAINTENANCE">Maintenance</option>
                </select>
              </label>
            </div>
            <label className="grid max-w-xs gap-1.5 text-sm font-bold text-slate-800">Urutan tampil
              <input required type="number" min="0" max="100000" step="1" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} className={adminInputClass} />
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-slate-800">Deskripsi (opsional)
              <textarea rows={2} maxLength={5000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={adminInputClass} />
            </label>
            <p className="rounded-xl bg-violet-50 p-3 text-sm leading-6 text-violet-950">
              Harga modal hanya dikirim ke endpoint admin yang memeriksa role ADMIN. Endpoint katalog pelanggan tidak menyertakan harga modal.
            </p>
            <div className="mt-1 flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Batal</button>
              <button type="submit" disabled={saving || gameList.items.length === 0} className="btn-primary disabled:opacity-60">{saving ? "Menyimpan…" : "Simpan produk"}</button>
            </div>
          </form>
        </AdminModal>
      ) : null}
    </div>
  );
}
