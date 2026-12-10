import { AuthConfigurationError, assertAuthConfigured, sessionCookie } from "@/lib/auth/session";
import { getCurrentUser } from "@/lib/auth/current-user";
import { jsonError, jsonSuccess } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
    assertAuthConfigured();
    const user = await getCurrentUser();

    if (user) {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "LOGOUT",
          entityType: "User",
          entityId: user.id,
        },
      });
    }

    const response = jsonSuccess({ success: true });
    response.cookies.set(sessionCookie.name, "", {
      ...sessionCookie.options,
      maxAge: 0,
    });

    return response;
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return jsonError(
        500,
        "AUTH_CONFIGURATION_ERROR",
        "Authentication is not configured.",
      );
    }

    return jsonError(500, "INTERNAL_ERROR", "Unable to sign out.");
  }
}