export type ApiError = { code: string; message: string; details?: Record<string, string> };

export type CurrentUser = { id: string; email: string; role: "CUSTOMER" | "ADMIN" | "SUPPORT" | "FINANCE" };
export type Category = { id: string; name: string; slug: string; description: string | null; imageUrl: string | null };
export type Game = { id: string; code: string; slug: string; name: string; publisher: string | null; description: string | null; imageUrl: string | null; startingPrice?: string | null; category: { id: string; name: string; slug: string } };
export type Product = { id: string; sku: string; name: string; description: string | null; denomination: string | null; currency: string; faceValue: string; sellingPrice: string };
export type GameDetail = Omit<Game, "category"> & { inputSchema: unknown; category: { id: string; name: string; slug: string }; products: Product[] };

export type OrderItem = { id: string; gameId: string; gameProductId: string | null; gameName: string; productName: string; productSku: string; denomination: string | null; customerInput: Record<string, unknown>; quantity: number; unitPrice: string; totalAmount: string };
export type Order = { id: string; orderNumber: string; email: string | null; phone: string | null; currency: string; subtotalAmount: string; discountAmount: string; feeAmount: string; totalAmount: string; status: string; expiresAt: string | null; paidAt: string | null; createdAt: string; updatedAt: string; items: OrderItem[]; transactions: Array<{ id: string; reference: string; type: string; status: string; amount: string; currency: string; createdAt: string }> };
export type OrderStatusLookup = { orderNumber: string; status: string; totalAmount: string; currency: string; createdAt: string; updatedAt: string; items: Array<{ gameName: string; productName: string; denomination: string | null }> };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...init });
  const body = (await response.json().catch(() => null)) as { data?: T; error?: ApiError } | null;
  if (!response.ok || !body?.data) {
    throw body?.error ?? { code: "REQUEST_FAILED", message: "Permintaan tidak dapat diproses." };
  }
  return body.data;
}

export function getCurrentUser() { return request<{ user: CurrentUser }>("/api/auth/me").then(({ user }) => user); }
export function logout() { return fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }); }
export function getCategories() { return request<{ categories: Category[] }>("/api/catalog/categories").then(({ categories }) => categories); }
export function getGames(query = "", limit = 24) { const params = new URLSearchParams({ limit: String(limit) }); if (query) params.set("q", query); return request<{ games: Game[] }>(`/api/catalog/games?${params}`).then(({ games }) => games); }
export function getGame(slug: string) { return request<{ game: GameDetail }>(`/api/catalog/games/${encodeURIComponent(slug)}/products`).then(({ game }) => game); }
export function getOrders() { return request<{ orders: Order[] }>("/api/orders?limit=50").then(({ orders }) => orders); }
export function getOrder(id: string) { return request<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}`).then(({ order }) => order); }
export function getOrderStatus(code: string, contact: string) { return request<{ order: OrderStatusLookup }>("/api/orders/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, contact }) }).then(({ order }) => order); }
export function createOrder(input: { gameProductId: string; customerInput: Record<string, unknown>; email?: string; phone?: string }, key: string) { return request<{ order: Order }>("/api/orders", { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": key }, body: JSON.stringify(input) }).then(({ order }) => order); }
export function formatMoney(value: string, currency = "IDR") { return new Intl.NumberFormat("id-ID", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(value)); }
export function isApiError(error: unknown): error is ApiError { return typeof error === "object" && error !== null && "message" in error; }
