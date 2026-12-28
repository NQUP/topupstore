import { enforceRateLimit } from "@/lib/shared-rate-limit";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import {
  consumeOrderLookupAttempt,
  getOrderLookupClientIp,
  recordOrderLookupFailure,
  recordOrderLookupSuccess,
} from "@/lib/rate-limit";
import { getOrderStatusByNumber } from "@/lib/orders/service";
import { validateOrderLookup } from "@/lib/validation";

function tooManyRequests(retryAfterSeconds: number) {
  const response = jsonError(
    429,
    "RATE_LIMITED",
    "Terlalu banyak percobaan. Silakan coba lagi nanti.",
  );
  response.headers.set("Retry-After", String(Math.max(1, retryAfterSeconds)));
  return response;
}

export async function POST(request: Request) {
  const clientIp = getOrderLookupClientIp(request);
  const shared = await enforceRateLimit("lookup", clientIp, 10, 60_000);
  if (shared) return shared;
  const rateLimit = consumeOrderLookupAttempt(clientIp);

  if (!rateLimit.allowed) {
    return tooManyRequests(rateLimit.retryAfterSeconds);
  }

  const parsed = validateOrderLookup(await readJsonBody(request));
  if ("errors" in parsed) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      "Data pencarian pesanan tidak valid.",
      parsed.errors,
    );
  }

  try {
    const order = await getOrderStatusByNumber(
      parsed.data.orderNumber,
      parsed.data.factor,
    );
    if (!order) {
      recordOrderLookupFailure(clientIp);
      return jsonError(404, "ORDER_NOT_FOUND", "Pesanan tidak ditemukan.");
    }

    recordOrderLookupSuccess(clientIp);
    return jsonSuccess({ order });
  } catch {
    return jsonError(
      500,
      "INTERNAL_ERROR",
      "Status pesanan tidak dapat dimuat.",
    );
  }
}
