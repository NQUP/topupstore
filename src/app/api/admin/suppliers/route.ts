import { requireAdminApi, isAdminResponse, parseAdminPagination } from "@/lib/admin/api";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonSuccess } from "@/lib/http";

export async function GET(request: Request) {
  const admin = await requireAdminApi();
  if (isAdminResponse(admin)) return admin;
  const pagination = parseAdminPagination(new URL(request.url).searchParams);
  if (!pagination) return jsonError(400, "INVALID_PAGINATION", "Invalid pagination.");
  const [total, suppliers] = await prisma.$transaction([
    prisma.supplier.count(),
    prisma.supplier.findMany({ skip: pagination.skip, take: pagination.limit, orderBy: { name: "asc" }, select: { id: true, name: true, code: true, status: true, _count: { select: { products: true } } } }),
  ]);
  return jsonSuccess({ suppliers, pagination: { page: pagination.page, limit: pagination.limit, total, totalPages: Math.ceil(total / pagination.limit) } });
}
