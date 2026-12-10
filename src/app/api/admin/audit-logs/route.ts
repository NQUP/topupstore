import { isAdminResponse, parseAdminPagination, requireAdminApi } from "@/lib/admin/api";
import { jsonError, jsonSuccess } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const pagination = parseAdminPagination(new URL(request.url).searchParams); if (!pagination) return jsonError(400, "VALIDATION_ERROR", "Invalid pagination.");
  const [total, logs] = await prisma.$transaction([
    prisma.auditLog.count(),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: pagination.skip, take: pagination.limit, select: { id: true, action: true, entityType: true, entityId: true, ipAddress: true, userAgent: true, createdAt: true, user: { select: { id: true, email: true, role: true } }, afterData: true } }),
  ]);
  return jsonSuccess({ auditLogs: logs.map(log => ({ ...log, user: log.user ? { id: log.user.id, email: log.user.email, role: log.user.role } : null })), pagination: { page: pagination.page, limit: pagination.limit, total, totalPages: Math.ceil(total / pagination.limit) } });
}
