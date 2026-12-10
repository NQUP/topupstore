import type { Prisma } from "@/generated/prisma/client";
import { jsonError, jsonSuccess } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { parseCatalogQuery, parsePositiveInteger } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = parsePositiveInteger(searchParams.get("page"), 1, 10_000);
  const limit = parsePositiveInteger(searchParams.get("limit"), 20, 100);
  const category = parseCatalogQuery(searchParams.get("category"), 120);
  const query = parseCatalogQuery(searchParams.get("q"), 100);

  if (!page || !limit || category === null || query === null) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid catalog query parameters.");
  }

  const where: Prisma.GameWhereInput = {
    status: "ACTIVE",
    category: {
      is: {
        isActive: true,
        ...(category ? { slug: category } : {}),
      },
    },
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { publisher: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, games] = await prisma.$transaction([
    prisma.game.count({ where }),
    prisma.game.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        code: true,
        slug: true,
        name: true,
        publisher: true,
        description: true,
        imageUrl: true,
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        products: {
          where: { status: "ACTIVE" },
          orderBy: { sellingPrice: "asc" },
          take: 1,
          select: { sellingPrice: true },
        },
      },
    }),
  ]);

  return jsonSuccess({
    games: games.map(({ products, ...game }) => ({
      ...game,
      startingPrice: products[0]?.sellingPrice.toString() ?? null,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}