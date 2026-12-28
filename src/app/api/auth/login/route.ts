import { enforceRateLimit, rateLimitClientIp } from "@/lib/shared-rate-limit";
import { AuthConfigurationError, assertAuthConfigured, createSessionToken, sessionCookie } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/auth/password";
import { jsonError, jsonSuccess, readJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { validateLogin } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    assertAuthConfigured();
    const limited = await enforceRateLimit("login-ip", rateLimitClientIp(request), 10, 60_000);
    if (limited) return limited;

    const parsed = validateLogin(await readJsonBody(request));
    if ("errors" in parsed) {
      return jsonError(400, "VALIDATION_ERROR", "Invalid login data.", parsed.errors);
    }

    const accountLimited = await enforceRateLimit("login-account", parsed.data.email, 10, 5 * 60_000);
    if (accountLimited) return accountLimited;

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        role: true,
        status: true,
      },
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return jsonError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }

    if (user.status !== "ACTIVE") {
      return jsonError(403, "ACCOUNT_UNAVAILABLE", "This account is not available.");
    }

    const now = new Date();
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: now },
      }),
      prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "LOGIN",
          entityType: "User",
          entityId: user.id,
        },
      }),
    ]);

    const response = jsonSuccess({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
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

    return jsonError(500, "INTERNAL_ERROR", "Unable to sign in.");
  }
}