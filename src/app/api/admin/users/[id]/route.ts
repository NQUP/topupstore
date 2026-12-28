import type { UserRole } from "@/generated/prisma/enums";
import { getAuditRequestMetadata, isAdminResponse, requireAdminApi } from "@/lib/admin/api";
import { jsonError, jsonSuccess, isRecord, readJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };
const roles: readonly UserRole[] = ["CUSTOMER", "ADMIN", "SUPPORT", "FINANCE"];

export async function PATCH(request: Request, { params }: RouteContext) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const { id } = await params; const parsed = await readJsonBody(request);
  if (!isRecord(parsed) || typeof parsed.role !== "string") return jsonError(400, "VALIDATION_ERROR", "Invalid role change.");
  const role = roles.find((candidate) => candidate === parsed.role);
  if (!role) return jsonError(400, "VALIDATION_ERROR", "Invalid role change.");
  if (!isUuid(id)) return jsonError(400, "VALIDATION_ERROR", "Invalid user ID.");
  if (id === admin.id && role !== "ADMIN") return jsonError(409, "SELF_DEMOTION", "Admin tidak dapat mengubah perannya sendiri.");
  try {
    const user = await prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(82742001)::text`;
      const actor = await transaction.user.findUnique({ where: { id: admin.id }, select: { role: true, status: true } });
      if (actor?.role !== "ADMIN" || actor.status !== "ACTIVE") throw new Error("Admin access changed.");
      const existing = await transaction.user.findUnique({ where: { id } }); if (!existing) return null;
      const updated = await transaction.user.update({ where: { id }, data: { role } });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "UPDATE", entityType: "User", entityId: id, beforeData: { role: existing.role }, afterData: { role: updated.role }, metadata: getAuditRequestMetadata(request) ?? {} } });
      return { id: updated.id, email: updated.email, role: updated.role, status: updated.status };
    });
    if (!user) return jsonError(404, "USER_NOT_FOUND", "User not found.");
    return jsonSuccess({ user });
  } catch { return jsonError(500, "USER_UPDATE_FAILED", "Unable to update user."); }
}
