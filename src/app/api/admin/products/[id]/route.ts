import { getAuditRequestMetadata, isAdminResponse, requireAdminApi } from "@/lib/admin/api";
import { validateProduct } from "@/lib/admin/validation";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isPrismaKnownError, isUuid } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const { id } = await params; if (!isUuid(id)) return jsonError(400, "VALIDATION_ERROR", "Invalid product ID.");
  const parsed = validateProduct(await readJsonBody(request)); if ("errors" in parsed) return jsonError(400, "VALIDATION_ERROR", "Invalid product data.", parsed.errors);
  try {
    const product = await prisma.$transaction(async (transaction) => {
      const existing = await transaction.gameProduct.findUnique({
        where: { id },
        select: { gameId: true, sellingPrice: true, status: true },
      });
      if (!existing) return "missing" as const;
      const game = await transaction.game.findUnique({
        where: { id: parsed.data.gameId },
        select: { id: true, status: true },
      });
      if (!game) return "game_missing" as const;
      if (game.status !== "ACTIVE") return "game_inactive" as const;
      const conflict = await transaction.gameProduct.findUnique({
        where: { gameId_sku: { gameId: parsed.data.gameId, sku: parsed.data.sku } },
        select: { id: true },
      });
      if (conflict && conflict.id !== id) return "sku_conflict" as const;
      const updated = await transaction.gameProduct.update({ where: { id }, data: parsed.data });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "UPDATE", entityType: "Product", entityId: id, beforeData: { price: existing.sellingPrice.toString(), status: existing.status }, afterData: { price: updated.sellingPrice.toString(), status: updated.status }, metadata: getAuditRequestMetadata(request) } });
      return updated;
    });
    if (product === "missing") return jsonError(404, "PRODUCT_NOT_FOUND", "Product not found.");
    if (product === "game_missing") return jsonError(404, "GAME_NOT_FOUND", "Game not found.");
    if (product === "game_inactive") return jsonError(409, "GAME_INACTIVE", "This game is not active.");
    if (product === "sku_conflict") return jsonError(409, "SKU_EXISTS", "A product with this SKU already exists.");
    return jsonSuccess({ product });
  } catch (error) {
    if (isPrismaKnownError(error, "P2002")) return jsonError(409, "SKU_EXISTS", "A product with this SKU already exists.");
    return jsonError(500, "PRODUCT_UPDATE_FAILED", "Unable to update product.");
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  const { id } = await params; if (!isUuid(id)) return jsonError(400, "VALIDATION_ERROR", "Invalid product ID.");
  try {
    const outcome = await prisma.$transaction(async (transaction) => {
      const product = await transaction.gameProduct.findUnique({ where: { id }, include: { _count: { select: { orderItems: true, supplierProducts: true } } } });
      if (!product) return "missing" as const;
      if (product._count.orderItems || product._count.supplierProducts) return "related" as const;
      await transaction.gameProduct.delete({ where: { id } });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "DELETE", entityType: "Product", entityId: id, beforeData: { name: product.name, sku: product.sku }, metadata: getAuditRequestMetadata(request) } });
      return "deleted" as const;
    });
    if (outcome === "missing") return jsonError(404, "PRODUCT_NOT_FOUND", "Product not found.");
    if (outcome === "related") return jsonError(409, "PRODUCT_HAS_RELATIONS", "This product is still linked to orders or supplier inventory.");
    return jsonSuccess({ deleted: true });
  } catch { return jsonError(500, "PRODUCT_DELETE_FAILED", "Unable to delete product."); }
}
