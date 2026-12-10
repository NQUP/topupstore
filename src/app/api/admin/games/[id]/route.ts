import { getAuditRequestMetadata, isAdminResponse, requireAdminApi } from "@/lib/admin/api";
import { validateGame } from "@/lib/admin/validation";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isPrismaKnownError, isUuid } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const { id } = await params; if (!isUuid(id)) return jsonError(400, "VALIDATION_ERROR", "Invalid game ID.");
  const parsed = validateGame(await readJsonBody(request)); if ("errors" in parsed) return jsonError(400, "VALIDATION_ERROR", "Invalid game data.", parsed.errors);
  try {
    const game = await prisma.$transaction(async (transaction) => {
      const existing = await transaction.game.findUnique({ where: { id } }); if (!existing) return "missing" as const;
      const category = await transaction.category.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true } }); if (!category) return "category" as const;
      const updated = await transaction.game.update({ where: { id }, data: parsed.data });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "UPDATE", entityType: "Game", entityId: id, beforeData: { name: existing.name, code: existing.code, slug: existing.slug, status: existing.status, categoryId: existing.categoryId }, afterData: { name: updated.name, code: updated.code, slug: updated.slug, status: updated.status, categoryId: updated.categoryId }, metadata: getAuditRequestMetadata(request) } });
      return updated;
    });
    if (game === "missing") return jsonError(404, "GAME_NOT_FOUND", "Game not found.");
    if (game === "category") return jsonError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    return jsonSuccess({ game });
  } catch (error) {
    if (isPrismaKnownError(error, "P2002")) return jsonError(409, "GAME_IDENTIFIER_EXISTS", "A game with this code or slug already exists.");
    return jsonError(500, "GAME_UPDATE_FAILED", "Unable to update game.");
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const { id } = await params; if (!isUuid(id)) return jsonError(400, "VALIDATION_ERROR", "Invalid game ID.");
  try {
    const outcome = await prisma.$transaction(async (transaction) => {
      const game = await transaction.game.findUnique({ where: { id }, include: { _count: { select: { products: true, orderItems: true, promotions: true } } } });
      if (!game) return "missing" as const;
      if (game._count.products || game._count.orderItems || game._count.promotions) return "related" as const;
      await transaction.game.delete({ where: { id } });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "DELETE", entityType: "Game", entityId: id, beforeData: { name: game.name, code: game.code, slug: game.slug }, metadata: getAuditRequestMetadata(request) } });
      return "deleted" as const;
    });
    if (outcome === "missing") return jsonError(404, "GAME_NOT_FOUND", "Game not found.");
    if (outcome === "related") return jsonError(409, "GAME_HAS_RELATIONS", "This game is still used by products, orders, or promotions.");
    return jsonSuccess({ deleted: true });
  } catch { return jsonError(500, "GAME_DELETE_FAILED", "Unable to delete game."); }
}
