import { isAdminResponse, parseAdminPagination, serializeDecimal, requireAdminApi } from "@/lib/admin/api";
import { jsonError, jsonSuccess } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const orderSelect = {
  id: true, orderNumber: true, userId: true, email: true, phone: true, currency: true,
  subtotalAmount: true, discountAmount: true, feeAmount: true, totalAmount: true, status: true,
  expiresAt: true, paidAt: true, completedAt: true, cancelledAt: true, createdAt: true, updatedAt: true,
  items: { select: { id: true, gameName: true, productName: true, customerInput: true, quantity: true, unitPrice: true, totalAmount: true, game: { select: { name: true, code: true } }, product: { select: { name: true, sku: true } } } },
  payments: { orderBy: { createdAt: "asc" }, select: { id: true, status: true, amount: true, providerReference: true, providerMetadata: true, paymentMethod: { select: { name: true, code: true } } } },
} as const;

export async function GET(request: Request) {
  const admin = await requireAdminApi();
  if (isAdminResponse(admin)) return admin;

  const pagination = parseAdminPagination(new URL(request.url).searchParams);
  if (!pagination) return jsonError(400, "VALIDATION_ERROR", "Invalid pagination.");

  const [total, orders] = await prisma.$transaction([
    prisma.order.count(),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, skip: pagination.skip, take: pagination.limit, select: orderSelect }),
  ]);

  return jsonSuccess({
    orders: serializeDecimal(orders.map(order => ({ ...order, payments: order.payments.map(({ providerMetadata, ...payment }) => ({
      ...payment, reviewRequired: !!(providerMetadata && typeof providerMetadata === "object" && !Array.isArray(providerMetadata) && providerMetadata.reviewRequired === true),
    })) })), ["subtotalAmount", "discountAmount", "feeAmount", "totalAmount", "items.unitPrice", "items.totalAmount", "payments.amount"]),
    pagination: { page: pagination.page, limit: pagination.limit, total, totalPages: Math.ceil(total / pagination.limit) },
  });
}
