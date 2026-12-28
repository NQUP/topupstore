import { jsonError, jsonSuccess, isRecord, readJsonBody } from "@/lib/http";
import { validNotificationSignature } from "@/lib/payments/midtrans";
import { PaymentConflict, PaymentNotFound, reconcilePayment } from "@/lib/payments/service";

export async function POST(request: Request) {
  const secret = process.env.MIDTRANS_SIGNATURE_SECRET;
  if (!secret || process.env.MIDTRANS_ENABLED !== "true") return jsonError(503, "PAYMENT_UNAVAILABLE", "Webhook not configured.");
  const body = await readJsonBody(request);
  if (!isRecord(body) || !validNotificationSignature(body, secret) || typeof body.order_id !== "string" || body.order_id.length > 32) {
    return jsonError(400, "INVALID_SIGNATURE", "Invalid notification.");
  }
  try {
    // Never apply the notification's status or amount directly; query Midtrans.
    const result = await reconcilePayment(body.order_id);
    if (result.status === "NOT_STARTED") return jsonError(503, "STATUS_UNAVAILABLE", "Retry later.");
    return jsonSuccess({ received: true });
  } catch (error) {
    if (error instanceof PaymentNotFound) return jsonError(404, "ORDER_NOT_FOUND", "Order not found.");
    if (error instanceof PaymentConflict) return jsonError(409, "PAYMENT_CONFLICT", "Manual reconciliation needed.");
    return jsonError(503, "STATUS_UNAVAILABLE", "Retry later.");
  }
}
