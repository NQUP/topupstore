import { AuthConfigurationError, assertAuthConfigured } from "@/lib/auth/session";
import { getCurrentUser } from "@/lib/auth/current-user";
import { jsonError, jsonSuccess } from "@/lib/http";

export async function GET() {
  try {
    assertAuthConfigured();
    const user = await getCurrentUser();

    if (!user) {
      return jsonError(401, "UNAUTHENTICATED", "Authentication is required.");
    }

    return jsonSuccess({ user });
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      return jsonError(
        500,
        "AUTH_CONFIGURATION_ERROR",
        "Authentication is not configured.",
      );
    }

    return jsonError(500, "INTERNAL_ERROR", "Unable to load current user.");
  }
}