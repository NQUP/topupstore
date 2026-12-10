import { getCurrentUser, type AuthenticatedUser } from "@/lib/auth/current-user";
import { jsonError } from "@/lib/http";

export async function requireAdminApi(): Promise<AuthenticatedUser | ReturnType<typeof jsonError>> {
  const user = await getCurrentUser();
  if (!user) return jsonError(401, "UNAUTHENTICATED", "Authentication is required.");
  if (user.role !== "ADMIN") return jsonError(403, "ADMIN_ACCESS_REQUIRED", "Administrator access is required.");
  return user;
}

export function isAdminResponse(value: AuthenticatedUser | ReturnType<typeof jsonError>): value is ReturnType<typeof jsonError> {
  return value instanceof Response;
}

export function getAuditRequestMetadata(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ipAddress = forwardedFor?.split(",")[0]?.trim() || undefined;
  const userAgent = request.headers.get("user-agent") || undefined;
  return {
    ...(ipAddress ? { ipAddress: ipAddress.slice(0, 64) } : {}),
    ...(userAgent ? { userAgent: userAgent.slice(0, 1024) } : {}),
  };
}

export function parseAdminPagination(searchParams: URLSearchParams) {
  const pageValue = searchParams.get("page") ?? "1";
  const limitValue = searchParams.get("limit") ?? "20";
  if (!/^\d+$/.test(pageValue) || !/^\d+$/.test(limitValue)) return null;

  const page = Number(pageValue);
  const limit = Number(limitValue);
  if (!Number.isSafeInteger(page) || !Number.isSafeInteger(limit) || page < 1 || limit < 1 || limit > 100) return null;
  return { page, limit, skip: (page - 1) * limit };
}

export function serializeDecimal(value: unknown, fields: readonly string[]): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => serializeDecimal(item, fields));
  }
  if (!value || typeof value !== "object") {
    return value;
  }

  const serialized: Record<string, unknown> = { ...value };
  for (const field of fields) {
    const separator = field.indexOf(".");
    if (separator >= 0) {
      const key = field.slice(0, separator);
      const nested = serialized[key];
      if (nested !== undefined) {
        serialized[key] = serializeDecimal(nested, [field.slice(separator + 1)]);
      }
      continue;
    }

    const fieldValue = serialized[field];
    if (fieldValue && typeof fieldValue === "object" && "toString" in fieldValue) {
      serialized[field] = String(fieldValue);
    }
  }
  return serialized;
}
