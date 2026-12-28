import { prisma } from "@/lib/prisma";
import { requireAdminApi, isAdminResponse } from "@/lib/admin/api";
import { isRecord, jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { reconcilePayment } from "@/lib/payments/service";
import { enforceRateLimit } from "@/lib/shared-rate-limit";
import { isUuid } from "@/lib/validation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminApi();
  if (isAdminResponse(admin)) return admin;
  const { id } = await params;
  const data = await readJsonBody(request);
  if (!isUuid(id) || !isRecord(data) || typeof data.reference !== "string" || data.reference.trim().length < 4 || data.reference.length > 191) {
    return jsonError(400, "INVALID_REFERENCE", "Referensi pengiriman wajib diisi (4–191 karakter).");
  }
  const reference = data.reference.trim();
  const limited = await enforceRateLimit("admin-fulfill", admin.id, 15, 60_000);
  if (limited) return limited;
  try {
    const current = await prisma.order.findUnique({ where: { id }, select: { orderNumber: true, status: true } });
    if (!current) return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    if (current.status === "COMPLETED") return jsonSuccess({ status: "COMPLETED" });
    const verified = await reconcilePayment(current.orderNumber);
    if (verified.status !== "PAID") return jsonError(409, "FULFILLMENT_BLOCKED", "Pembayaran tidak terverifikasi atau memerlukan pemeriksaan.");
    const result = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id}::uuid FOR UPDATE`;
      const order = await tx.order.findUnique({ where: { id }, include: { payments: true } });
      if (!order) return "missing";
      if (order.status === "COMPLETED") return "completed";
      const paid = order.payments.find(p => p.status === "PAID" && p.amount.eq(order.totalAmount) && p.currency === order.currency);
      const review = order.payments.some(p => p.providerMetadata && typeof p.providerMetadata === "object" && !Array.isArray(p.providerMetadata) && p.providerMetadata.reviewRequired === true);
      if (order.status !== "PROCESSING" || !order.paidAt || !paid || review) return "blocked";
      await tx.order.update({ where: { id }, data: { status: "COMPLETED", completedAt: new Date() } });
      await tx.auditLog.create({ data: { userId: admin.id, action: "STATUS_CHANGE", entityType: "Order", entityId: id, beforeData: { status: "PROCESSING" }, afterData: { status: "COMPLETED" }, metadata: { source: "manual_fulfillment", reference } } });
      return "completed";
    });
    if (result === "missing") return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    if (result === "blocked") return jsonError(409, "FULFILLMENT_BLOCKED", "Pesanan belum dibayar secara terverifikasi atau sedang dalam pemeriksaan.");
    return jsonSuccess({ status: "COMPLETED" });
  } catch { return jsonError(500, "FULFILLMENT_FAILED", "Tidak dapat menyelesaikan pesanan."); }
}
