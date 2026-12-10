export type AdminPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  _count: { games: number; children: number };
};

export type AdminGameField = {
  name: string;
  label: string;
  placeholder?: string;
  required: boolean;
};

export type AdminGame = {
  id: string;
  categoryId: string;
  code: string;
  slug: string;
  name: string;
  publisher: string | null;
  description: string | null;
  imageUrl: string | null;
  inputSchema: unknown;
  status: "ACTIVE" | "INACTIVE" | "MAINTENANCE";
  sortOrder: number;
  category: { id: string; name: string; slug: string };
  _count: { products: number; orderItems: number };
};

export type AdminProduct = {
  id: string;
  gameId: string;
  sku: string;
  name: string;
  description: string | null;
  denomination: string | null;
  currency: string;
  faceValue: string;
  costPrice: string | null;
  sellingPrice: string;
  status: "ACTIVE" | "INACTIVE" | "OUT_OF_STOCK" | "MAINTENANCE";
  sortOrder: number;
  game: { id: string; name: string; code: string };
};

export type AdminOverviewMetrics = {
  totalOrders: number;
  pendingOrders: number;
  successfulTransactions: number;
  pendingTransactions: number;
  successfulRevenue: string;
  activeGames: number;
  users: number;
};

type AdminEnvelope<T> =
  | { data: T }
  | { error: { code?: string; message?: string } };

export async function adminRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "same-origin",
    cache: "no-store",
  });
  const body = await response.json().catch(() => null) as AdminEnvelope<T> | null;

  if (!response.ok) {
    const message = body && "error" in body
      ? body.error.message
      : undefined;
    throw new Error(message || `Permintaan admin gagal (${response.status}).`);
  }
  if (!body || !("data" in body)) {
    throw new Error("Respons admin tidak valid.");
  }

  return body.data;
}

export function getAdminErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Terjadi kesalahan. Silakan coba lagi.";
}

export function formatAdminMoney(value: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
