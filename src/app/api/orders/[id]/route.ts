import { getCurrentUser } from "@/lib/auth/current-user";
import { jsonError, jsonSuccess } from "@/lib/http";
import { getOrderById } from "@/lib/orders/service";
import { isUuid } from "@/lib/validation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return jsonError(401, "UNAUTHENTICATED", "Authentication is required.");
  }

  const { id } = await params;
  if (!isUuid(id)) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid order ID.");
  }

  try {
    const order = await getOrderById(user, id);
    if (!order) {
      return jsonError(404, "ORDER_NOT_FOUND", "Order not found.");
    }

    return jsonSuccess({ order });
  } catch {
    return jsonError(500, "INTERNAL_ERROR", "Unable to load order.");
  }
}
