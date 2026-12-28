import { createHash, timingSafeEqual } from "node:crypto";

export type MidtransStatus = {
  order_id: string;
  transaction_id: string;
  gross_amount: string;
  currency: string;
  transaction_status: string;
  fraud_status?: string;
};

export class MidtransUnavailable extends Error {}

function config() {
  if (process.env.MIDTRANS_ENABLED !== "true" || !process.env.MIDTRANS_SERVER_KEY) {
    throw new MidtransUnavailable("Pembayaran Midtrans belum diaktifkan.");
  }
  const production = process.env.MIDTRANS_ENV === "production";
  return {
    key: process.env.MIDTRANS_SERVER_KEY,
    snap: production ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com",
    api: production ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com",
  };
}

export function assertMidtransConfigured() { config(); }

async function call(url: string, init?: RequestInit) {
  const { key } = config();
  return fetch(url, {
    ...init,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8_000),
    headers: { Authorization: `Basic ${Buffer.from(key + ":").toString("base64")}`, Accept: "application/json", "Content-Type": "application/json" },
  });
}

export function isTrustedSnapUrl(value: unknown, origin: string) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.origin === origin && url.pathname.startsWith("/snap/") && !url.username && !url.password;
  } catch { return false; }
}

export function trustedSnapUrl(value: unknown): value is string {
  return isTrustedSnapUrl(value, config().snap);
}

export async function createSnap(input: { orderNumber: string; amount: number; email: string; phone?: string; orderId: string; expiresAt: Date }) {
  const { snap } = config();
  const base = process.env.APP_URL;
  if (!base) throw new MidtransUnavailable("APP_URL belum dikonfigurasi.");
  const finish = new URL(`/orders/${input.orderId}`, base);
  if (finish.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(finish.hostname)) throw new MidtransUnavailable("APP_URL harus HTTPS.");
  const now = new Date();
  const remaining = Math.floor((input.expiresAt.getTime() - now.getTime()) / 60_000);
  if (remaining < 1) throw new MidtransUnavailable("Waktu pembayaran telah habis.");
  const startTime = now.toISOString().slice(0, 19).replace("T", " ") + " +0000";
  const response = await call(snap + "/snap/v1/transactions", {
    method: "POST",
    body: JSON.stringify({
      transaction_details: { order_id: input.orderNumber, gross_amount: input.amount },
      customer_details: { email: input.email, ...(input.phone ? { phone: input.phone } : {}) },
      credit_card: { secure: true },
      callbacks: { finish: finish.toString() },
      expiry: { start_time: startTime, unit: "minutes", duration: remaining },
    }),
  });
  const data = await response.json();
  if (!response.ok || !isTrustedSnapUrl(data?.redirect_url, snap)) throw new MidtransUnavailable("Midtrans tidak dapat membuat pembayaran. Coba perbarui status dahulu.");
  return data.redirect_url as string;
}

export async function fetchMidtransStatus(orderNumber: string): Promise<MidtransStatus | null> {
  const { api } = config();
  const response = await call(`${api}/v2/${encodeURIComponent(orderNumber)}/status`);
  const data = await response.json();
  if (response.status === 404 || String(data?.status_code) === "404") return null;
  if (!response.ok || typeof data?.transaction_id !== "string" || data.order_id !== orderNumber ||
      typeof data.gross_amount !== "string" || typeof data.currency !== "string" || typeof data.transaction_status !== "string") {
    throw new MidtransUnavailable("Status transaksi belum bisa diverifikasi.");
  }
  return data;
}

export function validNotificationSignature(data: Record<string, unknown>, secret: string) {
  const { order_id, status_code, gross_amount, signature_key } = data;
  if (typeof order_id !== "string" || typeof status_code !== "string" || typeof gross_amount !== "string" ||
      typeof signature_key !== "string" || !/^[0-9a-f]{128}$/i.test(signature_key)) return false;
  const expected = createHash("sha512").update(order_id + status_code + gross_amount + secret).digest();
  return timingSafeEqual(expected, Buffer.from(signature_key, "hex"));
}

// Unknown or challenged status must never authorize fulfillment.
export function classifyMidtrans(s: Pick<MidtransStatus, "transaction_status" | "fraud_status">) {
  if (s.fraud_status === "deny") return "FAILED";
  if ((s.transaction_status === "settlement" && (!s.fraud_status || s.fraud_status === "accept")) ||
      (s.transaction_status === "capture" && s.fraud_status === "accept")) return "PAID";
  switch (s.transaction_status) {
    case "expire": return "EXPIRED";
    case "cancel": return "CANCELLED";
    case "deny": case "failure": return "FAILED";
    case "refund": case "partial_refund": case "chargeback": case "partial_chargeback": return "REVIEW";
    default: return "PENDING";
  }
}
