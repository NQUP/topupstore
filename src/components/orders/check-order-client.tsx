"use client";

import { CircleAlert, ClipboardList, LoaderCircle, Search } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  formatMoney,
  getOrderStatus,
  isApiError,
  type OrderStatusLookup,
} from "@/lib/client-api";
import { statusClass, statusLabel } from "./orders-client";

export default function CheckOrderClient() {
  const [code, setCode] = useState("");
  const [contact, setContact] = useState("");
  const [order, setOrder] = useState<OrderStatusLookup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function checkOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setOrder(null);
    setError(null);

    try {
      setOrder(
        await getOrderStatus(code.trim().toUpperCase(), contact.trim()),
      );
    } catch (caught) {
      setError(
        isApiError(caught)
          ? caught.message
          : "Status pesanan tidak dapat dimuat. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  }

  const item = order?.items[0];

  return (
    <section className="page-shell section-space">
      <div className="card mx-auto max-w-2xl px-6 py-10 sm:px-10">
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-3xl bg-violet-100 text-violet-700">
            <ClipboardList className="size-7" />
          </span>
          <h1 className="mt-5 text-3xl font-black tracking-tight text-slate-900">
            Cek pesanan Anda
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">
            Masukkan kode pesanan untuk melihat status terbaru, tanpa perlu masuk
            ke akun.
          </p>
        </div>

        <form onSubmit={checkOrder} className="mx-auto mt-8 max-w-lg">
          <label
            htmlFor="order-code"
            className="mb-2 block text-left text-sm font-bold text-slate-700"
          >
            Kode pesanan
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="order-code"
              className="input-base font-mono uppercase"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="Contoh: TS-1A2B3C4"
              maxLength={25}
              autoComplete="off"
              required
            />
            <button type="submit" className="btn-primary shrink-0" disabled={loading}>
              {loading ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Search className="size-4" />
              )}
              {loading ? "Mencari..." : "Cek pesanan"}
            </button>
          </div>
          <p className="mt-2 text-left text-xs text-slate-400">
            Kode pesanan dapat dilihat setelah checkout.
          </p>
          <label
            htmlFor="order-contact"
            className="mb-2 mt-5 block text-left text-sm font-bold text-slate-700"
          >
            Email atau nomor WhatsApp pemesan
          </label>
          <input
            id="order-contact"
            className="input-base"
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            placeholder="Email atau nomor WhatsApp saat checkout"
            maxLength={255}
            autoComplete="off"
            required
          />
          <p className="mt-2 text-left text-xs text-slate-400">
            Gunakan email atau nomor WhatsApp yang tercantum pada pesanan.
          </p>
        </form>

        {error ? (
          <div
            role="alert"
            className="mx-auto mt-6 flex max-w-lg gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-700"
          >
            <CircleAlert className="size-5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        {order ? (
          <div className="mx-auto mt-7 max-w-lg rounded-2xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Kode pesanan
                </p>
                <p className="mt-1 font-mono font-bold text-slate-800">
                  {order.orderNumber}
                </p>
              </div>
              <span className={`status-pill ${statusClass(order.status)}`}>
                {statusLabel(order.status)}
              </span>
            </div>
            <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Game
                </dt>
                <dd className="mt-1 text-sm font-bold text-slate-700">
                  {item?.gameName ?? "Pesanan game"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Produk
                </dt>
                <dd className="mt-1 text-sm font-bold text-slate-700">
                  {item?.denomination ?? item?.productName ?? "-"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Total
                </dt>
                <dd className="mt-1 text-sm font-bold text-slate-700">
                  {formatMoney(order.totalAmount, order.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Dibuat
                </dt>
                <dd className="mt-1 text-sm font-bold text-slate-700">
                  {new Date(order.createdAt).toLocaleString("id-ID")}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </div>
    </section>
  );
}
