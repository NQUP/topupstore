import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonSuccess } from "@/lib/http";

function matches(request: Request) {
  const secret = process.env.MAINTENANCE_SECRET;
  if (!secret || secret.length < 32) return false;
  const expected = Buffer.from("Bearer " + secret);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function POST(request: Request) {
  if (!matches(request)) return jsonError(401, "UNAUTHENTICATED", "Unauthorized.");
  const now = new Date();
  const candidates = await prisma.order.findMany({ where: { status: "AWAITING_PAYMENT", expiresAt: { lte: now }, payments: { none: {} } }, select: { id: true }, take: 100 });
  let expired = 0;
  for (const { id } of candidates) {
    expired += await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id}::uuid FOR UPDATE`;
      const result = await tx.order.updateMany({ where: { id, status: "AWAITING_PAYMENT", expiresAt: { lte: now }, payments: { none: {} } }, data: { status: "EXPIRED" } });
      if (result.count) {
        await tx.transaction.updateMany({ where: { orderId: id, type: "PAYMENT", status: "PENDING" }, data: { status: "CANCELLED", processedAt: now } });
        await tx.auditLog.create({ data: { action: "STATUS_CHANGE", entityType: "Order", entityId: id, afterData: { status: "EXPIRED" }, metadata: { source: "maintenance" } } });
      }
      return result.count;
    });
  }
  const removed = await prisma.rateLimitBucket.deleteMany({ where: { expiresAt: { lt: now } } });
  return jsonSuccess({ expired, removedRateLimitBuckets: removed.count });
}
