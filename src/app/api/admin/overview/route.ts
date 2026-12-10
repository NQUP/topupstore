import { isAdminResponse, requireAdminApi } from "@/lib/admin/api";
import { jsonError, jsonSuccess } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireAdminApi();
  if (isAdminResponse(admin)) return admin;

  try {
    const [totalOrders, pendingOrders, successfulTransactions, pendingTransactions, revenue, activeGames, users] = await prisma.$transaction([
      prisma.order.count(),
      prisma.order.count({ where: { status: { in: ["PENDING", "AWAITING_PAYMENT"] } } }),
      prisma.transaction.count({ where: { status: "SUCCEEDED" } }),
      prisma.transaction.count({ where: { status: { in: ["PENDING", "PROCESSING"] } } }),
      prisma.transaction.aggregate({ where: { type: "PAYMENT", status: "SUCCEEDED" }, _sum: { amount: true } }),
      prisma.game.count({ where: { status: "ACTIVE" } }),
      prisma.user.count(),
    ]);

    return jsonSuccess({
      metrics: {
        totalOrders,
        pendingOrders,
        successfulTransactions,
        pendingTransactions,
        successfulRevenue: revenue._sum.amount?.toString() ?? "0",
        activeGames,
        users,
      },
    });
  } catch {
    return jsonError(500, "ADMIN_OVERVIEW_FAILED", "Unable to load dashboard metrics.");
  }
}
