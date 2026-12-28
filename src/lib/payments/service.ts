import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { assertMidtransConfigured, classifyMidtrans, createSnap, fetchMidtransStatus, trustedSnapUrl } from "./midtrans";

export class PaymentConflict extends Error {}
export class PaymentNotFound extends Error {}
const paymentKey = (id: string) => `midtrans:${id}`;

async function lockOrder(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id}::uuid FOR UPDATE`;
}

function details(value: Prisma.JsonValue | null) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

async function payableOrder(tx: Prisma.TransactionClient, orderId: string, userId: string) {
  await lockOrder(tx, orderId);
  const order = await tx.order.findFirst({ where: { id: orderId, userId }, include: { payments: true } });
  if (!order) throw new PaymentNotFound();
  if (order.status !== "AWAITING_PAYMENT" || order.paidAt) throw new PaymentConflict("Pesanan tidak menunggu pembayaran.");
  const expiresAt = order.expiresAt ?? new Date(order.createdAt.getTime() + 60 * 60_000);
  if (expiresAt.getTime() < Date.now() + 60_000) throw new PaymentConflict("Waktu pembayaran telah habis.");
  const amount = order.totalAmount.toNumber();
  if (order.currency !== "IDR" || !order.totalAmount.isInteger() || !Number.isSafeInteger(amount) || amount <= 0) throw new PaymentConflict("Midtrans memerlukan nominal IDR bulat dan positif.");
  const payment = order.payments.find(p => p.idempotencyKey === paymentKey(order.id));
  if (order.payments.some(p => p.id !== payment?.id)) throw new PaymentConflict("Pesanan memiliki metode pembayaran lain.");
  if (payment && (payment.status !== "PENDING" || details(payment.providerMetadata).reviewRequired === true)) throw new PaymentConflict("Pembayaran tidak dapat dimulai ulang.");
  return { order, payment, expiresAt, amount };
}

export async function startPayment(orderId: string, userId: string) {
  assertMidtransConfigured();
  // Commit the reservation before contacting Midtrans, so a webhook can reconcile
  // even if the provider response or the subsequent database write is lost.
  await prisma.$transaction(async tx => {
    const { order, payment, expiresAt } = await payableOrder(tx, orderId, userId);
    if (payment) return;
    const method = await tx.paymentMethod.upsert({
      where: { code: "MIDTRANS_SNAP" },
      create: { code: "MIDTRANS_SNAP", name: "Midtrans Snap", provider: "midtrans" },
      update: {},
    });
    if (!method.isActive || method.provider !== "midtrans") throw new PaymentConflict("Metode pembayaran tidak aktif.");
    const reserved = await tx.payment.create({
      data: { orderId, paymentMethodId: method.id, idempotencyKey: paymentKey(order.id), amount: order.totalAmount, currency: order.currency, expiresAt },
    });
    await tx.order.update({ where: { id: order.id }, data: { expiresAt } });
    await tx.transaction.updateMany({ where: { orderId, type: "PAYMENT", status: "PENDING", paymentId: null }, data: { paymentId: reserved.id } });
  });
  return prisma.$transaction(async tx => {
    const { order, payment, amount, expiresAt } = await payableOrder(tx, orderId, userId);
    if (!payment) throw new PaymentConflict("Reservasi pembayaran tidak ditemukan.");
    const previous = details(payment.providerMetadata).redirectUrl;
    if (previous && trustedSnapUrl(previous)) return { redirectUrl: previous };
    const existingStatus = await fetchMidtransStatus(order.orderNumber);
    if (existingStatus) throw new PaymentConflict("Transaksi sudah ada di Midtrans. Perbarui status pembayaran.");
    const redirectUrl = await createSnap({ orderNumber: order.orderNumber, amount, email: order.email ?? "", phone: order.phone ?? undefined, orderId, expiresAt });
    await tx.payment.update({ where: { id: payment.id }, data: { providerMetadata: { redirectUrl } } });
    return { redirectUrl };
  }, { timeout: 24_000 });
}

export async function reconcilePayment(orderNumber: string, ownerId?: string) {
  const order = await prisma.order.findFirst({ where: { orderNumber, ...(ownerId ? { userId: ownerId } : {}) }, select: { id: true } });
  if (!order) throw new PaymentNotFound();
  return applyVerifiedStatus(order.id, orderNumber);
}

async function applyVerifiedStatus(orderId: string, orderNumber: string) {
  return prisma.$transaction(async tx => {
    await lockOrder(tx, orderId);
    const observed = await fetchMidtransStatus(orderNumber);
    if (!observed) return { status: "NOT_STARTED" };
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { payments: true } });
    if (order.orderNumber !== observed.order_id || order.currency !== observed.currency ||
        !/^\d+(?:\.\d{1,2})?$/.test(observed.gross_amount) || !order.totalAmount.eq(new Prisma.Decimal(observed.gross_amount))) {
      throw new PaymentConflict("Nominal, mata uang, atau identitas pembayaran tidak cocok.");
    }
    const payment = order.payments.find(p => p.idempotencyKey === paymentKey(order.id));
    if (!payment || (payment.providerReference && payment.providerReference !== observed.transaction_id)) throw new PaymentConflict("Pembayaran tidak cocok. Perlu rekonsiliasi admin.");
    if (!payment.amount.eq(order.totalAmount) || payment.currency !== order.currency) throw new PaymentConflict("Nominal pembayaran lokal tidak cocok.");
    const state = classifyMidtrans(observed);
    if (state === "PENDING") return { status: "PENDING" };
    const oldMetadata = details(payment.providerMetadata);
    if (state === "REVIEW" || (payment.status === "PAID" && state !== "PAID")) {
      if (oldMetadata.reviewRequired === true && oldMetadata.providerStatus === observed.transaction_status) return { status: "REVIEW" };
      await tx.payment.update({ where: { id: payment.id }, data: { providerMetadata: { ...oldMetadata, reviewRequired: true, providerStatus: observed.transaction_status }, providerReference: observed.transaction_id } });
      await tx.auditLog.create({ data: { action: "PAYMENT_CALLBACK", entityType: "Payment", entityId: payment.id, metadata: { provider: "midtrans", reviewRequired: true, status: observed.transaction_status } } });
      return { status: "REVIEW" };
    }
    if (oldMetadata.reviewRequired === true) return { status: "REVIEW" };
    if (payment.status === state) return { status: payment.status };
    if (state !== "PAID" && payment.status !== "PENDING") return { status: payment.status };
    const now = new Date();
    await tx.payment.update({ where: { id: payment.id }, data: {
      status: state, providerReference: observed.transaction_id,
      providerMetadata: { ...oldMetadata, providerStatus: observed.transaction_status },
      ...(state === "PAID" ? { paidAt: now } : {}),
    } });
    await tx.transaction.updateMany({ where: { orderId, type: "PAYMENT", paymentId: payment.id }, data: {
      status: state === "PAID" ? "SUCCEEDED" : state === "FAILED" ? "FAILED" : "CANCELLED", processedAt: now,
    } });
    if (state === "PAID" && ["AWAITING_PAYMENT", "EXPIRED", "FAILED", "CANCELLED"].includes(order.status)) {
      await tx.order.update({ where: { id: orderId }, data: { status: "PROCESSING", paidAt: now, cancelledAt: null } });
    } else if (state !== "PAID" && order.status === "AWAITING_PAYMENT") {
      await tx.order.update({ where: { id: orderId }, data: { status: state, ...(state === "CANCELLED" ? { cancelledAt: now } : {}) } });
    }
    await tx.auditLog.create({ data: { action: "PAYMENT_CALLBACK", entityType: "Payment", entityId: payment.id, beforeData: { status: payment.status }, afterData: { status: state }, metadata: { provider: "midtrans" } } });
    return { status: state };
  }, { timeout: 15_000 });
}
