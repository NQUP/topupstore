"use client";

import { useState } from "react";
import { CreditCard, RefreshCw } from "lucide-react";
import { getOrder, isApiError, type Order } from "@/lib/client-api";

export default function PaymentActions({ order, onUpdate }: { order: Order; onUpdate: (order: Order) => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const pending = order.status === "AWAITING_PAYMENT";
  if (!pending && order.status !== "PROCESSING") return null;

  async function submit(refresh: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(order.id)}/payment${refresh ? "?action=refresh" : ""}`, {
        method: "POST", cache: "no-store", credentials: "same-origin",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "Pembayaran belum tersedia.");
      if (!refresh && typeof result.data?.redirectUrl === "string") {
        window.location.assign(result.data.redirectUrl);
        return;
      }
      onUpdate(await getOrder(order.id));
      setMessage(result.data?.status === "NOT_STARTED" ? "Pembayaran belum tercatat di Midtrans." : "Status pembayaran diperbarui.");
    } catch (error) {
      setMessage(isApiError(error) ? error.message : "Tidak dapat memperbarui pembayaran.");
    } finally { setBusy(false); }
  }

  return <div className="mt-5 grid gap-3">
    {pending && <button disabled={busy} type="button" className="btn-primary w-full" onClick={() => submit(false)}><CreditCard className="size-4" /> Bayar melalui Midtrans</button>}
    <button disabled={busy} type="button" className="btn-secondary w-full" onClick={() => submit(true)}><RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} /> Perbarui status pembayaran</button>
    {message && <p role="status" className="text-sm text-slate-600">{message}</p>}
    {order.expiresAt && pending && <p className="text-xs text-slate-500">Batas waktu: {new Date(order.expiresAt).toLocaleString("id-ID")}</p>}
  </div>;
}
