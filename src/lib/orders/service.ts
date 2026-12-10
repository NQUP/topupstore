import { createHash, randomUUID } from "node:crypto";

import type { Prisma } from "@/generated/prisma/client";
import type { OrderStatus } from "@/generated/prisma/enums";
import type { AuthenticatedUser } from "@/lib/auth/current-user";
import type { ValidatedOrder } from "@/lib/validation";
import { prisma } from "@/lib/prisma";

import { assertOrderStatusTransition } from "./status";

const orderSelect = {
  id: true,
  orderNumber: true,
  email: true,
  phone: true,
  currency: true,
  subtotalAmount: true,
  discountAmount: true,
  feeAmount: true,
  totalAmount: true,
  status: true,
  expiresAt: true,
  paidAt: true,
  completedAt: true,
  cancelledAt: true,
  createdAt: true,
  updatedAt: true,
  items: {
    select: {
      id: true,
      gameId: true,
      gameProductId: true,
      gameName: true,
      productName: true,
      productSku: true,
      denomination: true,
      customerInput: true,
      quantity: true,
      unitPrice: true,
      totalAmount: true,
    },
  },
  transactions: {
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      reference: true,
      type: true,
      status: true,
      amount: true,
      currency: true,
      processedAt: true,
      createdAt: true,
    },
  },
} as const satisfies Prisma.OrderSelect;

type OrderRecord = Prisma.OrderGetPayload<{ select: typeof orderSelect }>;

type AuditRequestMetadata = {
  ipAddress?: string;
  userAgent?: string;
};

export class OrderProductUnavailableError extends Error {
  constructor() {
    super("The selected game product is unavailable.");
  }
}

export class OrderIdempotencyConflictError extends Error {
  constructor() {
    super("The idempotency key belongs to another user.");
  }
}

function createOrderNumber() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();

  return `ORD-${date}-${suffix}`;
}

function createTransactionReference() {
  return `TXN-${randomUUID().replaceAll("-", "").slice(0, 24).toUpperCase()}`;
}

function createPaymentTransactionIdempotencyKey(orderIdempotencyKey: string) {
  return createHash("sha256")
    .update(`payment:${orderIdempotencyKey}`)
    .digest("hex");
}

function serializeOrder(order: OrderRecord) {
  return {
    ...order,
    subtotalAmount: order.subtotalAmount.toString(),
    discountAmount: order.discountAmount.toString(),
    feeAmount: order.feeAmount.toString(),
    totalAmount: order.totalAmount.toString(),
    items: order.items.map((item) => ({
      ...item,
      unitPrice: item.unitPrice.toString(),
      totalAmount: item.totalAmount.toString(),
    })),
    transactions: order.transactions.map((transaction) => ({
      ...transaction,
      amount: transaction.amount.toString(),
    })),
  };
}

async function findOrderByIdempotencyKey(idempotencyKey: string) {
  return prisma.order.findUnique({
    where: { idempotencyKey },
    select: orderSelect,
  });
}

export function getAuditRequestMetadata(request: Request): AuditRequestMetadata {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ipAddress = forwardedFor?.split(",", 1)[0]?.trim() || undefined;
  const userAgent = request.headers.get("user-agent")?.slice(0, 1024) || undefined;

  return {
    ...(ipAddress ? { ipAddress: ipAddress.slice(0, 64) } : {}),
    ...(userAgent ? { userAgent } : {}),
  };
}

export async function createOrder(
  user: AuthenticatedUser,
  input: ValidatedOrder,
  idempotencyKey: string,
  auditMetadata: AuditRequestMetadata,
) {
  const existingOrder = await findOrderByIdempotencyKey(idempotencyKey);
  if (existingOrder) {
    const owner = await prisma.order.findUnique({
      where: { id: existingOrder.id },
      select: { userId: true },
    });
    if (owner?.userId !== user.id) {
      throw new OrderIdempotencyConflictError();
    }

    return { order: serializeOrder(existingOrder), created: false };
  }

  try {
    const order = await prisma.$transaction(async (transaction) => {
      const product = await transaction.gameProduct.findFirst({
        where: {
          id: input.gameProductId,
          status: "ACTIVE",
          game: {
            is: {
              status: "ACTIVE",
              category: { is: { isActive: true } },
            },
          },
        },
        select: {
          id: true,
          sku: true,
          name: true,
          denomination: true,
          currency: true,
          costPrice: true,
          sellingPrice: true,
          game: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!product) {
        throw new OrderProductUnavailableError();
      }

      const orderNumber = createOrderNumber();
      const createdOrder = await transaction.order.create({
        data: {
          userId: user.id,
          orderNumber,
          idempotencyKey,
          email: input.email ?? user.email,
          ...(input.phone ? { phone: input.phone } : {}),
          currency: product.currency,
          subtotalAmount: product.sellingPrice,
          discountAmount: 0,
          feeAmount: 0,
          totalAmount: product.sellingPrice,
          status: "AWAITING_PAYMENT",
          items: {
            create: {
              gameId: product.game.id,
              gameProductId: product.id,
              gameName: product.game.name,
              productName: product.name,
              productSku: product.sku,
              ...(product.denomination
                ? { denomination: product.denomination }
                : {}),
              customerInput: input.customerInput as Prisma.InputJsonObject,
              quantity: 1,
              unitPrice: product.sellingPrice,
              ...(product.costPrice ? { unitCost: product.costPrice } : {}),
              totalAmount: product.sellingPrice,
            },
          },
          transactions: {
            create: {
              reference: createTransactionReference(),
              idempotencyKey: createPaymentTransactionIdempotencyKey(idempotencyKey),
              type: "PAYMENT",
              status: "PENDING",
              amount: product.sellingPrice,
              currency: product.currency,
              description: "Payment pending for order creation.",
              metadata: { source: "order_api" },
            },
          },
        },
        select: orderSelect,
      });

      await transaction.auditLog.create({
        data: {
          userId: user.id,
          action: "CREATE",
          entityType: "Order",
          entityId: createdOrder.id,
          ...auditMetadata,
          afterData: {
            orderNumber: createdOrder.orderNumber,
            status: createdOrder.status,
            totalAmount: createdOrder.totalAmount.toString(),
            currency: createdOrder.currency,
          },
          metadata: { source: "api" },
        },
      });

      return createdOrder;
    });

    return { order: serializeOrder(order), created: true };
  } catch (error) {
    if (!(error instanceof OrderProductUnavailableError) && isUniqueConstraintError(error)) {
      const duplicateOrder = await findOrderByIdempotencyKey(idempotencyKey);
      if (duplicateOrder) {
        const owner = await prisma.order.findUnique({
          where: { id: duplicateOrder.id },
          select: { userId: true },
        });
        if (owner?.userId === user.id) {
          return { order: serializeOrder(duplicateOrder), created: false };
        }
      }

      if (duplicateOrder) {
        throw new OrderIdempotencyConflictError();
      }
    }

    throw error;
  }
}

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export async function listOrders(
  user: AuthenticatedUser,
  page: number,
  limit: number,
  status?: OrderStatus,
) {
  const isAdmin = user.role === "ADMIN";
  const where: Prisma.OrderWhereInput = {
    ...(!isAdmin ? { userId: user.id } : {}),
    ...(status ? { status } : {}),
  };

  const [total, orders] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: orderSelect,
    }),
  ]);

  return {
    orders: orders.map(serializeOrder),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getOrderById(user: AuthenticatedUser, orderId: string) {
  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      ...(user.role === "ADMIN" ? {} : { userId: user.id }),
    },
    select: orderSelect,
  });

  return order ? serializeOrder(order) : null;
}

export class OrderNotFoundError extends Error {
  constructor() {
    super("Order not found.");
  }
}

export async function transitionOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  actorUserId: string | null,
  auditMetadata: AuditRequestMetadata,
) {
  return prisma.$transaction(async (transaction) => {
    const currentOrder = await transaction.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
      },
    });

    if (!currentOrder) {
      throw new OrderNotFoundError();
    }

    assertOrderStatusTransition(currentOrder.status, nextStatus);
    const now = new Date();
    const updatedOrder = await transaction.order.update({
      where: { id: currentOrder.id },
      data: {
        status: nextStatus,
        ...(nextStatus === "COMPLETED" ? { completedAt: now } : {}),
        ...(nextStatus === "CANCELLED" ? { cancelledAt: now } : {}),
      },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        updatedAt: true,
      },
    });

    await transaction.auditLog.create({
      data: {
        ...(actorUserId ? { userId: actorUserId } : {}),
        action: "STATUS_CHANGE",
        entityType: "Order",
        entityId: updatedOrder.id,
        ...auditMetadata,
        beforeData: { status: currentOrder.status },
        afterData: { status: updatedOrder.status },
        metadata: { source: "order_status_transition" },
      },
    });

    return updatedOrder;
  });
}