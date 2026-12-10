import { getAuditRequestMetadata, isAdminResponse, parseAdminPagination, requireAdminApi } from "@/lib/admin/api";
import { validateGame } from "@/lib/admin/validation";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isPrismaKnownError } from "@/lib/validation";

export async function GET(request: Request) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const pagination = parseAdminPagination(new URL(request.url).searchParams); if (!pagination) return jsonError(400, "VALIDATION_ERROR", "Invalid pagination.");
  const [total, games] = await prisma.$transaction([
    prisma.game.count(),
    prisma.game.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], skip: pagination.skip, take: pagination.limit, select: { id: true, categoryId: true, code: true, slug: true, name: true, publisher: true, description: true, imageUrl: true, inputSchema: true, status: true, sortOrder: true, createdAt: true, updatedAt: true, category: { select: { id: true, name: true, slug: true } }, _count: { select: { products: true, orderItems: true } } } }),
  ]);
  return jsonSuccess({ games, pagination: { page: pagination.page, limit: pagination.limit, total, totalPages: Math.ceil(total / pagination.limit) } });
}

export async function POST(request: Request) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const parsed = validateGame(await readJsonBody(request)); if ("errors" in parsed) return jsonError(400, "VALIDATION_ERROR", "Invalid game data.", parsed.errors);
  try {
    const game = await prisma.$transaction(async (transaction) => {
      const category = await transaction.category.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true } });
      if (!category) return null;
      const created = await transaction.game.create({ data: parsed.data });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "CREATE", entityType: "Game", entityId: created.id, afterData: { name: created.name, code: created.code, slug: created.slug, status: created.status, categoryId: created.categoryId }, metadata: getAuditRequestMetadata(request) } });
      return created;
    });
    if (!game) return jsonError(404, "CATEGORY_NOT_FOUND", "Category not found.");
    return jsonSuccess({ game }, { status: 201 });
  } catch (error) {
    if (isPrismaKnownError(error, "P2002")) return jsonError(409, "GAME_IDENTIFIER_EXISTS", "A game with this code or slug already exists.");
    return jsonError(500, "GAME_CREATE_FAILED", "Unable to create game.");
  }
}
