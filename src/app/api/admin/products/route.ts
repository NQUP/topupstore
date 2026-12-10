import { getAuditRequestMetadata, isAdminResponse, parseAdminPagination, requireAdminApi } from "@/lib/admin/api";
import { validateProduct } from "@/lib/admin/validation";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isPrismaKnownError } from "@/lib/validation";

export async function GET(request: Request) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const pagination = parseAdminPagination(new URL(request.url).searchParams); if (!pagination) return jsonError(400, "VALIDATION_ERROR", "Invalid pagination.");
  const [total, products] = await prisma.$transaction([
    prisma.gameProduct.count(),
    prisma.gameProduct.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], skip: pagination.skip, take: pagination.limit, select: { id: true, gameId: true, sku: true, name: true, description: true, denomination: true, currency: true, faceValue: true, costPrice: true, sellingPrice: true, status: true, sortOrder: true, createdAt: true, updatedAt: true, game: { select: { id: true, name: true, code: true } } } }),
  ]);
  return jsonSuccess({ products, pagination: { page: pagination.page, limit: pagination.limit, total, totalPages: Math.ceil(total / pagination.limit) } });
}

export async function POST(request: Request) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const parsed = validateProduct(await readJsonBody(request)); if ("errors" in parsed) return jsonError(400, "VALIDATION_ERROR", "Invalid product data.", parsed.errors);
  try {
    const product = await prisma.$transaction(async (transaction) => {
      const game = await transaction.game.findUnique({
        where: { id: parsed.data.gameId },
        select: { id: true, status: true },
      });
      if (!game) return null;
      if (!game.status.startsWith("ACTIVE")) return "game_inactive" as const;
      const conflict = await transaction.gameProduct.findUnique({
        where: { gameId_sku: { gameId: parsed.data.gameId, sku: parsed.data.sku } },
        select: { id: true },
      });
      if (conflict) return "sku_conflict" as const;
      const created = await transaction.gameProduct.create({ data: parsed.data });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "CREATE", entityType: "Product", entityId: created.id, afterData: { gameId: created.gameId, sku: created.sku, name: created.name, price: created.sellingPrice.toString(), status: created.status }, metadata: getAuditRequestMetadata(request) } });
      return created;
    });
    if (!product) return jsonError(404, "GAME_NOT_FOUND", "Game not found.");
    if (product === "game_inactive") return jsonError(409, "GAME_INACTIVE", "This game is not active.");
    if (product === "sku_conflict") return jsonError(409, "SKU_EXISTS", "A product with this SKU already exists.");
    return jsonSuccess({ product }, { status: 201 });
  } catch (error) {
    if (isPrismaKnownError(error, "P2002")) return jsonError(409, "SKU_EXISTS", "A product with this SKU already exists.");
    return jsonError(500, "PRODUCT_CREATE_FAILED", "Unable to create product.");
  }
}
