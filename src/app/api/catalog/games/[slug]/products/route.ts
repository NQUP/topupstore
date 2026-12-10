import { jsonError, jsonSuccess } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { slug } = await params;

  if (!/^[a-z0-9-]{1,120}$/.test(slug)) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid game slug.");
  }

  const game = await prisma.game.findFirst({
    where: {
      slug,
      status: "ACTIVE",
      category: { is: { isActive: true } },
    },
    select: {
      id: true,
      code: true,
      slug: true,
      name: true,
      publisher: true,
      description: true,
      imageUrl: true,
      inputSchema: true,
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      products: {
        where: { status: "ACTIVE" },
        orderBy: [{ sortOrder: "asc" }, { sellingPrice: "asc" }],
        select: {
          id: true,
          sku: true,
          name: true,
          description: true,
          denomination: true,
          currency: true,
          faceValue: true,
          sellingPrice: true,
        },
      },
    },
  });

  if (!game) {
    return jsonError(404, "GAME_NOT_FOUND", "Game not found.");
  }

  return jsonSuccess({
    game: {
      ...game,
      products: game.products.map((product) => ({
        ...product,
        faceValue: product.faceValue.toString(),
        sellingPrice: product.sellingPrice.toString(),
      })),
    },
  });
}