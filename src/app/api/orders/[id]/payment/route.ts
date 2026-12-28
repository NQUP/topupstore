import { getCurrentUser } from "@/lib/auth/current-user";
import { jsonError, jsonSuccess } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { enforceRateLimit } from "@/lib/shared-rate-limit";
import { isUuid } from "@/lib/validation";
import { PaymentConflict, PaymentNotFound, reconcilePayment, startPayment } from "@/lib/payments/service";
import { MidtransUnavailable } from "@/lib/payments/midtrans";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "UNAUTHENTICATED", "Masuk terlebih dahulu.");
  const { id } = await params;
  if (!isUuid(id)) return jsonError(400, "INVALID_ID", "ID tidak valid.");
  const limited = await enforceRateLimit("payment", user.id, 10, 60_000);
  if (limited) return limited;
  try {
    if (new URL(request.url).searchParams.get("action") === "refresh") {
      const order = await prisma.order.findFirst({ where: { id, userId: user.id }, select: { orderNumber: true } });
      if (!order) throw new PaymentNotFound();
      return jsonSuccess(await reconcilePayment(order.orderNumber, user.id));
    }
    return jsonSuccess(await startPayment(id, user.id));
  } catch (error) {
    if (error instanceof PaymentNotFound) return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    if (error instanceof PaymentConflict) return jsonError(409, "PAYMENT_CONFLICT", error.message);
    if (error instanceof MidtransUnavailable) return jsonError(503, "PAYMENT_UNAVAILABLE", error.message);
    return jsonError(503, "PAYMENT_FAILED", "Pembayaran belum dapat diproses. Perbarui status sebelum mencoba lagi.");
  }
}
