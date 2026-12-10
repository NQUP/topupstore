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
  type AdminGame,
  type AdminGameField,
} from "@/lib/admin/client";

type GameForm = {
  categoryId: string;
  code: string;
  slug: string;
  name: string;
  publisher: string;
  description: string;
  imageUrl: string;
  status: AdminGame["status"];
  sortOrder: string;
};

const defaultFields = (): AdminGameField[] => [
  { name: "userId", label: "User ID", placeholder: "ID pemain", required: true },
];

const emptyForm = (): GameForm => ({
  categoryId: "",
  code: "",
  slug: "",
  name: "",
  publisher: "",
  description: "",
  imageUrl: "",
  status: "ACTIVE",
  sortOrder: "0",
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getInputFields(value: unknown): AdminGameField[] {
  if (!isRecord(value) || !Array.isArray(value.fields)) return defaultFields();
  const fields = value.fields.flatMap((field): AdminGameField[] => {
    if (!isRecord(field) || typeof field.name !== "string" || typeof field.label !== "string") return [];
    return [{
      name: field.name,
      label: field.label,
      ...(typeof field.placeholder === "string" ? { placeholder: field.placeholder } : {}),
      required: field.required !== false,
    }];
  });
  return fields.length ? fields.slice(0, 6) : defaultFields();
}

export function GamesManager() {
  const list = useAdminList<AdminGame>("/api/admin/games", "games");
  const categoryList = useAdminList<AdminCategory>("/api/admin/categories", "categories");
  const [form, setForm] = useState<GameForm>(emptyForm);
  const [inputFields, setInputFields] = useState<AdminGameField[]>(defaultFields);
  const [editing, setEditing] = useState<AdminGame | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [actionError, setActionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const games = useMemo(() => list.items.filter((game) => {
    const matchesText = `${game.name} ${game.slug} ${game.code} ${game.category.name}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesStatus = statusFilter === "all" || game.status === statusFilter;
    const matchesCategory = categoryFilter === "all" || game.categoryId === categoryFilter;
    return matchesText && matchesStatus && matchesCategory;
  }), [categoryFilter, list.items, query, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm(), categoryId: categoryList.items[0]?.id ?? "" });
    setInputFields(defaultFields());
    setActionError(null);
    setModalOpen(true);
  }

  function openEdit(game: AdminGame) {
    setEditing(game);
    setForm({
      categoryId: game.categoryId,
      code: game.code,
      slug: game.slug,
      name: game.name,
      publisher: game.publisher ?? "",
      description: game.description ?? "",
      imageUrl: game.imageUrl ?? "",
      status: game.status,
      sortOrder: String(game.sortOrder),
    });
    setInputFields(getInputFields(game.inputSchema));
    setActionError(null);
    setModalOpen(true);
  }

  function makePayload(status = form.status) {
    return {
      categoryId: form.categoryId,
      code: form.code.trim().toUpperCase(),
      slug: form.slug.trim(),
      name: form.name.trim(),
      ...(form.publisher.trim() ? { publisher: form.publisher.trim() } : {}),
      ...(form.description.trim() ? { description: form.description.trim() } : {}),
      ...(form.imageUrl.trim() ? { imageUrl: form.imageUrl.trim() } : {}),
      status,
      sortOrder: Number(form.sortOrder),
      inputSchema: { fields: inputFields },
    };
  }

  async function saveGame(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setActionError(null);
    try {
      await adminRequest(
        editing ? `/api/admin/games/${editing.id}` : "/api/admin/games",
        { method: editing ? "PATCH" : "POST", body: JSON.stringify(makePayload()) },
      );
      setModalOpen(false);
      setSuccess(editing ? "Game berhasil diperbarui." : "Game berhasil ditambahkan.");
      list.refresh();
    } catch (caught) {
      setActionError(getAdminErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  async function toggleGame(game: AdminGame) {
    setActionError(null);
    setSuccess(null);
    try {
      const nextStatus = game.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      await adminRequest(`/api/admin/games/${game.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          categoryId: game.categoryId,
          code: game.code,
          slug: game.slug,
          name: game.name,
          ...(game.publisher ? { publisher: game.publisher } : {}),
          ...(game.description ? { description: game.description } : {}),
          ...(game.imageUrl ? { imageUrl: game.imageUrl } : {}),
          status: nextStatus,
          sortOrder: game.sortOrder,
          inputSchema: game.inputSchema,
        }),
      });
      setSuccess(`Game ${nextStatus === "ACTIVE" ? "diaktifkan" : "dinonaktifkan"}.`);
      list.refresh();
    } catch (caught) {
      setActionError(getAdminErrorMessage(caught));
    }
  }

  async function deleteGame(game: AdminGame) {
    if (!window.confirm(`Hapus game "${game.name}"?`)) return;
    setActionError(null);
    setSuccess(null);
    try {
      await adminRequest(`/api/admin/games/${game.id}`, { method: "DELETE" });
      setSuccess("Game berhasil dihapus.");
      list.refresh();
    } catch (caught) {
      setActionError(getAdminErrorMessage(caught));
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeading
        title="Game"
        description="Kelola identitas, kategori, gambar, dan field data pemain untuk setiap game."
        actionLabel="Tambah game"
        onAction={openCreate}
      />
      {categoryList.error ? <AdminNotice>Data kategori tidak dapat dimuat: {categoryList.error}</AdminNotice> : null}
      {list.error || actionError ? <AdminNotice>{actionError ?? list.error}</AdminNotice> : null}
      {success ? <AdminNotice tone="success">{success}</AdminNotice> : null}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-[1fr_180px_180px]">
          <label className="relative min-w-0">
            <span className="sr-only">Cari game</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} className={`${adminInputClass} pl-9`} placeholder="Cari nama, kode, slug..." />
          </label>
          <label>
            <span className="sr-only">Filter kategori game</span>
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className={adminInputClass}>
              <option value="all">Semua kategori</option>
              {categoryList.items.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter status game</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={adminInputClass}>
              <option value="all">Semua status</option>
              <option value="ACTIVE">Aktif</option>
              <option value="INACTIVE">Nonaktif</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-extrabold uppercase tracking-wide text-slate-600">
              <tr><th className="px-4 py-3">Nama game</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">Slug / kode</th><th className="px-4 py-3">Produk</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Aksi</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.error ? (
                <AdminTableState colSpan={6}>Data game tidak dapat dimuat.</AdminTableState>
              ) : list.loading ? (
                <AdminTableState colSpan={6}>Memuat game…</AdminTableState>
              ) : games.length ? games.map((game) => (
                <tr key={game.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-4"><p className="font-bold text-slate-900">{game.name}</p><p className="mt-1 text-sm text-slate-600">{game.publisher ?? "—"}</p></td>
                  <td className="px-4 py-4 text-slate-700">{game.category.name}</td>
                  <td className="px-4 py-4"><p className="text-slate-700">{game.slug}</p><p className="mt-1 text-xs font-semibold text-slate-500">{game.code}</p></td>
                  <td className="px-4 py-4 text-slate-700">{game._count.products}</td>
                  <td className="px-4 py-4"><AdminStatus active={game.status === "ACTIVE"} label={game.status === "ACTIVE" ? "Aktif" : game.status === "MAINTENANCE" ? "Maintenance" : "Nonaktif"} /></td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => openEdit(game)} className="rounded-lg p-2 text-slate-600 hover:bg-violet-50 hover:text-violet-800 focus-visible:outline-2 focus-visible:outline-violet-700" aria-label={`Edit ${game.name}`}><Pencil className="size-4" aria-hidden="true" /></button>
                      <button type="button" onClick={() => void toggleGame(game)} className="rounded-lg p-2 text-slate-600 hover:bg-amber-50 hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-amber-700" aria-label={`${game.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"} ${game.name}`}><Power className="size-4" aria-hidden="true" /></button>
                      <button type="button" onClick={() => void deleteGame(game)} className="rounded-lg p-2 text-rose-700 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-700" aria-label={`Hapus ${game.name}`}><Trash2 className="size-4" aria-hidden="true" /></button>
                    </div>
                  </td>
                </tr>
              )) : (
                <AdminTableState colSpan={6}>{query || statusFilter !== "all" || categoryFilter !== "all" ? "Tidak ada game yang sesuai filter." : "Belum ada game. Tambahkan game setelah kategori tersedia."}</AdminTableState>
              )}
            </tbody>
          </table>
        </div>
        <AdminPagination page={list.page} totalPages={list.pagination.totalPages} total={list.pagination.total} onPageChange={list.changePage} />
      </section>

      {modalOpen ? (
        <AdminModal title={editing ? "Edit game" : "Tambah game"} onClose={() => setModalOpen(false)}>
          <form onSubmit={saveGame} className="grid gap-4">
            {actionError ? <AdminNotice>{actionError}</AdminNotice> : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Nama game
                <input required maxLength={150} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={adminInputClass} />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Kategori
                <select required value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })} className={adminInputClass}>
                  <option value="">Pilih kategori</option>
                  {categoryList.items.map((category) => <option value={category.id} key={category.id}>{category.name}{category.isActive ? "" : " (nonaktif)"}</option>)}
                </select>
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Slug
                <input required maxLength={120} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} className={adminInputClass} placeholder="contoh: nama-game" />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Kode game
                <input required minLength={2} maxLength={64} pattern="[A-Za-z0-9][A-Za-z0-9_-]+" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} className={adminInputClass} placeholder="GAME_CODE" />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Publisher (opsional)
                <input maxLength={150} value={form.publisher} onChange={(event) => setForm({ ...form, publisher: event.target.value })} className={adminInputClass} />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-slate-800">Status
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as GameForm["status"] })} className={adminInputClass}>
                  <option value="ACTIVE">Aktif</option><option value="INACTIVE">Nonaktif</option><option value="MAINTENANCE">Maintenance</option>
                </select>
              </label>
            </div>
            <label className="grid gap-1.5 text-sm font-bold text-slate-800">Deskripsi
              <textarea rows={3} maxLength={5000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={adminInputClass} />
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-slate-800">Logo / gambar game URL
              <input type="url" maxLength={2048} value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} className={adminInputClass} placeholder="https://..." />
              <span className="text-sm font-normal text-slate-600">Schema hanya menyediakan imageUrl; banner terpisah belum didukung.</span>
            </label>
            <label className="grid max-w-xs gap-1.5 text-sm font-bold text-slate-800">Urutan tampil
              <input type="number" min="0" max="100000" step="1" required value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} className={adminInputClass} />
            </label>

            <fieldset className="grid gap-3 rounded-xl border border-slate-200 p-4">
              <legend className="px-1 text-sm font-extrabold text-slate-900">Input data pemain</legend>
              <p className="text-sm text-slate-600">Tambahkan User ID, Zone ID, atau field lain sesuai kebutuhan game.</p>
              {inputFields.map((field, index) => (
                <div className="grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]" key={`${index}-${field.name}`}>
                  <label className="grid gap-1 text-sm font-semibold text-slate-700">Key
                    <input required maxLength={64} pattern="[A-Za-z][A-Za-z0-9_]*" value={field.name} onChange={(event) => setInputFields((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))} className={adminInputClass} placeholder="userId / zoneId" />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-slate-700">Label
                    <input required maxLength={100} value={field.label} onChange={(event) => setInputFields((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item))} className={adminInputClass} placeholder="User ID" />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-slate-700">Placeholder
                    <input maxLength={150} value={field.placeholder ?? ""} onChange={(event) => setInputFields((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, placeholder: event.target.value } : item))} className={adminInputClass} />
                  </label>
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center">
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <input type="checkbox" checked={field.required} onChange={(event) => setInputFields((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, required: event.target.checked } : item))} className="size-4 accent-violet-700" /> Wajib
                    </label>
                    {inputFields.length > 1 ? <button type="button" onClick={() => setInputFields((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="text-sm font-bold text-rose-700 underline">Hapus field</button> : null}
                  </div>
                </div>
              ))}
              <button type="button" disabled={inputFields.length >= 6} onClick={() => setInputFields((current) => [...current, { name: "", label: "", required: true }])} className="justify-self-start text-sm font-bold text-violet-800 underline disabled:opacity-50">
                Tambah field ({inputFields.length}/6)
              </button>
            </fieldset>

            <div className="mt-1 flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Batal</button>
              <button type="submit" disabled={saving || categoryList.items.length === 0} className="btn-primary disabled:opacity-60">{saving ? "Menyimpan…" : "Simpan game"}</button>
            </div>
          </form>
        </AdminModal>
      ) : null}
    </div>
  );
}
