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
  getAdminErrorMessage,
  type AdminCategory,
} from "@/lib/admin/client";

type CategoryForm = {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: string;
};

const emptyForm = (): CategoryForm => ({
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  isActive: true,
  sortOrder: "0",
});

export function CategoriesManager() {
  const list = useAdminList<AdminCategory>("/api/admin/categories", "categories");
  const [form, setForm] = useState<CategoryForm>(emptyForm);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const categories = useMemo(() => list.items.filter((category) => {
    const matchesText = `${category.name} ${category.slug}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "active" ? category.isActive : !category.isActive);
    return matchesText && matchesStatus;
  }), [list.items, query, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setActionError(null);
    setModalOpen(true);
  }

  function openEdit(category: AdminCategory) {
    setEditing(category);
    setForm({
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      imageUrl: category.imageUrl ?? "",
      isActive: category.isActive,
      sortOrder: String(category.sortOrder),
    });
    setActionError(null);
    setModalOpen(true);
  }

  function payload(isActive = form.isActive) {
    return {
      name: form.name.trim(),
      slug: form.slug.trim(),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      ...(form.imageUrl.trim() ? { imageUrl: form.imageUrl.trim() } : {}),
      isActive,
      sortOrder: Number(form.sortOrder),
    };
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setActionError(null);
    try {
      await adminRequest(
        editing ? `/api/admin/categories/${editing.id}` : "/api/admin/categories",
        { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload()) },
      );
      setModalOpen(false);
      setSuccess(editing ? "Kategori berhasil diperbarui." : "Kategori berhasil ditambahkan.");
      list.refresh();
    } catch (caught) {
      setActionError(getAdminErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategory(category: AdminCategory) {
    setActionError(null);
    setSuccess(null);
    try {
      await adminRequest(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: category.name,
          slug: category.slug,
          ...(category.description ? { description: category.description } : {}),
          ...(category.imageUrl ? { imageUrl: category.imageUrl } : {}),
          isActive: !category.isActive,
          sortOrder: category.sortOrder,
        }),
      });
      setSuccess(`Kategori ${category.isActive ? "dinonaktifkan" : "diaktifkan"}.`);
      list.refresh();
    } catch (caught) {
      setActionError(getAdminErrorMessage(caught));
    }
  }

  async function deleteCategory(category: AdminCategory) {
    if (!window.confirm(`Hapus kategori "${category.name}"?`)) return;
    setActionError(null);
    setSuccess(null);
    try {
      await adminRequest(`/api/admin/categories/${category.id}`, { method: "DELETE" });
      setSuccess("Kategori berhasil dihapus.");
      list.refresh();
    } catch (caught) {
      setActionError(getAdminErrorMessage(caught));
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeading
        title="Kategori"
        description="Kelola kategori katalog yang mengelompokkan game."
        actionLabel="Tambah kategori"
        onAction={openCreate}
      />
      {list.error || actionError ? <AdminNotice>{actionError ?? list.error}</AdminNotice> : null}
      {success ? <AdminNotice tone="success">{success}</AdminNotice> : null}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Cari kategori</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} className={`${adminInputClass} pl-9`} placeholder="Cari nama atau slug..." />
          </label>
          <label className="sm:w-44">
            <span className="sr-only">Filter status kategori</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={adminInputClass}>
              <option value="all">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-extrabold uppercase tracking-wide text-slate-600">
              <tr><th className="px-4 py-3">Nama kategori</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">Game</th><th className="px-4 py-3">Urutan</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Aksi</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.error ? (
                <AdminTableState colSpan={6}>Data kategori tidak dapat dimuat.</AdminTableState>
              ) : list.loading ? (
                <AdminTableState colSpan={6}>Memuat kategori…</AdminTableState>
              ) : categories.length ? categories.map((category) => (
                <tr key={category.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-4 font-bold text-slate-900">{category.name}</td>
                  <td className="px-4 py-4 text-slate-600">{category.slug}</td>
                  <td className="px-4 py-4 text-slate-700">{category._count.games}</td>
                  <td className="px-4 py-4 text-slate-700">{category.sortOrder}</td>
                  <td className="px-4 py-4"><AdminStatus active={category.isActive} /></td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => openEdit(category)} className="rounded-lg p-2 text-slate-600 hover:bg-violet-50 hover:text-violet-800 focus-visible:outline-2 focus-visible:outline-violet-700" aria-label={`Edit ${category.name}`}><Pencil className="size-4" aria-hidden="true" /></button>
                      <button type="button" onClick={() => void toggleCategory(category)} className="rounded-lg p-2 text-slate-600 hover:bg-amber-50 hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-amber-700" aria-label={`${category.isActive ? "Nonaktifkan" : "Aktifkan"} ${category.name}`}><Power className="size-4" aria-hidden="true" /></button>
                      <button type="button" onClick={() => void deleteCategory(category)} className="rounded-lg p-2 text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-700" aria-label={`Hapus ${category.name}`}><Trash2 className="size-4" aria-hidden="true" /></button>
                    </div>
                  </td>
                </tr>
              )) : (
                <AdminTableState colSpan={6}>{query || statusFilter !== "all" ? "Tidak ada kategori yang sesuai filter." : "Belum ada kategori. Tambahkan kategori pertama untuk mulai mengelola katalog."}</AdminTableState>
              )}
            </tbody>
          </table>
        </div>
        <AdminPagination page={list.page} totalPages={list.pagination.totalPages} total={list.pagination.total} onPageChange={list.changePage} />
      </section>

      {modalOpen ? (
        <AdminModal title={editing ? "Edit kategori" : "Tambah kategori"} onClose={() => setModalOpen(false)}>
          <form onSubmit={saveCategory} className="grid gap-4">
            {actionError ? <AdminNotice>{actionError}</AdminNotice> : null}
            <label className="grid gap-1.5 text-sm font-bold text-slate-800">Nama kategori
              <input required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={adminInputClass} />
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-slate-800">Slug
              <input required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} className={adminInputClass} placeholder="contoh: game-mobile" />
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-slate-800">Deskripsi
              <textarea maxLength={5000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={adminInputClass} />
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-slate-800">URL gambar (opsional)
              <input type="url" maxLength={2048} value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} className={adminInputClass} placeholder="https://..." />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Urutan tampil
                <input type="number" min="0" max="100000" step="1" required value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} className={adminInputClass} />
              </label>
              <label className="flex items-center gap-3 self-end rounded-xl bg-slate-50 p-3 text-sm font-bold text-slate-800">
                <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} className="size-4 accent-violet-700" />
                Kategori aktif
              </label>
            </div>
            <div className="mt-2 flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Batal</button>
              <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">{saving ? "Menyimpan…" : "Simpan kategori"}</button>
            </div>
          </form>
        </AdminModal>
      ) : null}
    </div>
  );
}
