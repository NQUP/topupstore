import { prisma } from "@/lib/prisma";
import { requireAdminApi, isAdminResponse } from "@/lib/admin/api";
import { jsonError, jsonSuccess } from "@/lib/http";
import { isUuid } from "@/lib/validation";
import { reconcilePayment } from "@/lib/payments/service";
import { enforceRateLimit } from "@/lib/shared-rate-limit";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminApi();
  if (isAdminResponse(admin)) return admin;
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, "INVALID_ID", "ID tidak valid.");
  const limited = await enforceRateLimit("admin-reconcile", admin.id, 30, 60_000);
  if (limited) return limited;
  try {
    const order = await prisma.order.findUnique({ where: { id }, select: { orderNumber: true } });
    if (!order) return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    return jsonSuccess(await reconcilePayment(order.orderNumber));
  } catch {
    return jsonError(409, "RECONCILIATION_FAILED", "Status tidak dapat diverifikasi. Periksa dashboard Midtrans.");
  }
}
