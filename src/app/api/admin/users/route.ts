import { isAdminResponse, parseAdminPagination, requireAdminApi } from "@/lib/admin/api";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonSuccess } from "@/lib/http";

export async function GET(request: Request) {
  const admin = await requireAdminApi();
  if (isAdminResponse(admin)) return admin;
  const pagination = parseAdminPagination(new URL(request.url).searchParams);
  if (!pagination) return jsonError(400, "INVALID_PAGINATION", "Invalid pagination.");
  const [total, users] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.findMany({ skip: pagination.skip, take: pagination.limit, orderBy: { createdAt: "desc" }, select: { id: true, email: true, role: true, status: true, createdAt: true, lastLoginAt: true } }),
  ]);
  return jsonSuccess({ users, viewerId: admin.id, pagination: { page: pagination.page, limit: pagination.limit, total, totalPages: Math.ceil(total / pagination.limit) } });
}
