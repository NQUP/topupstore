import { enforceRateLimit, rateLimitClientIp } from "@/lib/shared-rate-limit";
import { AuthConfigurationError, assertAuthConfigured, createSessionToken, sessionCookie } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { isPrismaKnownError, validateRegistration } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    assertAuthConfigured();
    const limited = await enforceRateLimit("register-ip", rateLimitClientIp(request), 5, 60_000);
    if (limited) return limited;

    const parsed = validateRegistration(await readJsonBody(request));
    if ("errors" in parsed) {
      return jsonError(400, "VALIDATION_ERROR", "Invalid registration data.", parsed.errors);
    }

    const { email, password, fullName } = parsed.data;
    const passwordHash = await hashPassword(password);
    const now = new Date();

    const user = await prisma.$transaction(async (transaction) =>
      transaction.user.create({
        data: {
          email,
          passwordHash,
          role: "CUSTOMER",
          status: "ACTIVE",
          lastLoginAt: now,
          ...(fullName
            ? {
                profile: {
                  create: {
                    fullName,
                    displayName: fullName,
                  },
                },
              }
            : {}),
          auditLogs: {
            create: {
              action: "CREATE",
              entityType: "User",
              metadata: { source: "registration" },
            },
          },
        },
        select: {
          id: true,
          email: true,
          role: true,
        },
      }),
    );

    const response = jsonSuccess(
      {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 },
    );
    response.cookies.set(
      sessionCookie.name,
      createSessionToken(user),
      sessionCookie.options,
    );

    return response;
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return jsonError(
        500,
        "AUTH_CONFIGURATION_ERROR",
        "Authentication is not configured.",
      );
    }

    if (isPrismaKnownError(error, "P2002")) {
      return jsonError(409, "EMAIL_ALREADY_REGISTERED", "Email is already registered.");
    }

    return jsonError(500, "INTERNAL_ERROR", "Unable to create account.");
  }
}