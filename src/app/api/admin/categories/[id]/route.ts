import { getAuditRequestMetadata, isAdminResponse, requireAdminApi } from "@/lib/admin/api";
import { validateCategory } from "@/lib/admin/validation";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isPrismaKnownError, isUuid } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const { id } = await params; if (!isUuid(id)) return jsonError(400, "VALIDATION_ERROR", "Invalid category ID.");
  const parsed = validateCategory(await readJsonBody(request)); if ("errors" in parsed) return jsonError(400, "VALIDATION_ERROR", "Invalid category data.", parsed.errors);
  try {
    const category = await prisma.$transaction(async (transaction) => {
      const existing = await transaction.category.findUnique({ where: { id } });
      if (!existing) return null;
      const updated = await transaction.category.update({ where: { id }, data: parsed.data });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "UPDATE", entityType: "Category", entityId: id, beforeData: { name: existing.name, slug: existing.slug, isActive: existing.isActive, sortOrder: existing.sortOrder }, afterData: { name: updated.name, slug: updated.slug, isActive: updated.isActive, sortOrder: updated.sortOrder }, metadata: getAuditRequestMetadata(request) } });
      return updated;
    });
    if (!category) return jsonError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    return jsonSuccess({ category });
  } catch (error) {
    if (isPrismaKnownError(error, "P2002")) return jsonError(409, "CATEGORY_SLUG_EXISTS", "A category with this slug already exists.");
    return jsonError(500, "CATEGORY_UPDATE_FAILED", "Unable to update category.");
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const { id } = await params; if (!isUuid(id)) return jsonError(400, "VALIDATION_ERROR", "Invalid category ID.");
  try {
    const outcome = await prisma.$transaction(async (transaction) => {
      const category = await transaction.category.findUnique({ where: { id }, include: { _count: { select: { games: true, children: true, promotions: true } } } });
      if (!category) return "missing" as const;
      if (category._count.games || category._count.children || category._count.promotions) return "related" as const;
      await transaction.category.delete({ where: { id } });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "DELETE", entityType: "Category", entityId: id, beforeData: { name: category.name, slug: category.slug }, metadata: getAuditRequestMetadata(request) } });
      return "deleted" as const;
    });
    if (outcome === "missing") return jsonError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    if (outcome === "related") return jsonError(409, "CATEGORY_HAS_RELATIONS", "This category is still used by other records.");
    return jsonSuccess({ deleted: true });
  } catch { return jsonError(500, "CATEGORY_DELETE_FAILED", "Unable to delete category."); }
}
