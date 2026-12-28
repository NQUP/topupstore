import { enforceRateLimit } from "@/lib/shared-rate-limit";
import { getCurrentUser } from "@/lib/auth/current-user";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import {
  createOrder,
  InvalidPlayerInputError,
  getAuditRequestMetadata,
  OrderIdempotencyConflictError,
  OrderProductUnavailableError,
  listOrders,
} from "@/lib/orders/service";
import {
  parseOrderStatus,
  parsePositiveInteger,
  validateIdempotencyKey,
  validateOrder,
} from "@/lib/validation";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError(401, "UNAUTHENTICATED", "Authentication is required.");
  }

  const limited = await enforceRateLimit("checkout", user.id, 15, 60_000);
  if (limited) return limited;

  const idempotencyKey = validateIdempotencyKey(
    request.headers.get("idempotency-key"),
  );
  if (!idempotencyKey) {
    return jsonError(
      400,
      "IDEMPOTENCY_KEY_REQUIRED",
      "A valid Idempotency-Key header is required.",
    );
  }

  const parsed = validateOrder(await readJsonBody(request));
  if ("errors" in parsed) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid order data.", parsed.errors);
  }

  try {
    const result = await createOrder(
      user,
      parsed.data,
      idempotencyKey,
      getAuditRequestMetadata(request),
    );

    return jsonSuccess(
      { order: result.order, idempotentReplay: !result.created },
      { status: result.created ? 201 : 200 },
    );
  } catch (error) {
    if (error instanceof InvalidPlayerInputError) return jsonError(400, "INVALID_PLAYER_INPUT", "Data pemain tidak sesuai dengan ketentuan game.");
    if (error instanceof OrderProductUnavailableError) {
      return jsonError(
        404,
        "GAME_PRODUCT_UNAVAILABLE",
        "The selected game product is unavailable.",
      );
    }
    if (error instanceof OrderIdempotencyConflictError) {
      return jsonError(
        409,
        "IDEMPOTENCY_KEY_CONFLICT",
        "The Idempotency-Key is already associated with a different request.",
      );
    }

    return jsonError(500, "ORDER_CREATION_FAILED", "Unable to create order.");
  }
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError(401, "UNAUTHENTICATED", "Authentication is required.");
  }

  const { searchParams } = new URL(request.url);
  const page = parsePositiveInteger(searchParams.get("page"), 1, 10_000);
  const limit = parsePositiveInteger(searchParams.get("limit"), 20, 100);
  const status = parseOrderStatus(searchParams.get("status"));

  if (!page || !limit || status === null) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid order query parameters.");
  }

  try {
    return jsonSuccess(await listOrders(user, page, limit, status));
  } catch {
    return jsonError(500, "INTERNAL_ERROR", "Unable to load orders.");
  }
}
