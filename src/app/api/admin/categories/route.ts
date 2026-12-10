import { getAuditRequestMetadata, isAdminResponse, parseAdminPagination, requireAdminApi } from "@/lib/admin/api";
import { validateCategory } from "@/lib/admin/validation";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isPrismaKnownError } from "@/lib/validation";

export async function GET(request: Request) {
  const admin = await requireAdminApi();
  if (isAdminResponse(admin)) return admin;
  const pagination = parseAdminPagination(new URL(request.url).searchParams);
  if (!pagination) return jsonError(400, "VALIDATION_ERROR", "Invalid pagination.");

  const [total, categories] = await prisma.$transaction([
    prisma.category.count(),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }], skip: pagination.skip, take: pagination.limit,
      select: { id: true, parentId: true, name: true, slug: true, description: true, imageUrl: true, isActive: true, sortOrder: true, createdAt: true, updatedAt: true, _count: { select: { games: true, children: true } } },
    }),
  ]);
  return jsonSuccess({ categories, pagination: { page: pagination.page, limit: pagination.limit, total, totalPages: Math.ceil(total / pagination.limit) } });
}

export async function POST(request: Request) {
  const admin = await requireAdminApi();
  if (isAdminResponse(admin)) return admin;
  const parsed = validateCategory(await readJsonBody(request));
  if ("errors" in parsed) return jsonError(400, "VALIDATION_ERROR", "Invalid category data.", parsed.errors);
  try {
    const category = await prisma.$transaction(async (transaction) => {
      const created = await transaction.category.create({ data: parsed.data });
      await transaction.auditLog.create({ data: { userId: admin.id, action: "CREATE", entityType: "Category", entityId: created.id, afterData: { name: created.name, slug: created.slug, isActive: created.isActive, sortOrder: created.sortOrder }, metadata: getAuditRequestMetadata(request) } });
      return created;
    });
    return jsonSuccess({ category }, { status: 201 });
  } catch (error) {
    if (isPrismaKnownError(error, "P2002")) return jsonError(409, "CATEGORY_SLUG_EXISTS", "A category with this slug already exists.");
    return jsonError(500, "CATEGORY_CREATE_FAILED", "Unable to create category.");
  }
}
