import { createHmac } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/http";
import { getOrderLookupClientIp } from "@/lib/rate-limit";

// Forwarding headers must be stripped/overwritten by the deployment's trusted proxy.
export const rateLimitClientIp = getOrderLookupClientIp;

export async function enforceRateLimit(scope: string, identity: string, maximum: number, windowMs: number) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return jsonError(503, "RATE_LIMIT_UNAVAILABLE", "Service temporarily unavailable.");
  const now = Date.now();
  const expires = new Date(Math.floor(now / windowMs) * windowMs + windowMs);
  const key = createHmac("sha256", secret).update(JSON.stringify([scope, identity, expires.getTime()])).digest("hex");
  try {
    const [entry] = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimitBucket" ("key", "count", "expiresAt") VALUES (${key}, 1, ${expires})
      ON CONFLICT ("key") DO UPDATE SET "count" = LEAST("RateLimitBucket"."count" + 1, ${maximum + 1})
      RETURNING "count"
    `;
    if (entry && entry.count <= maximum) return null;
    const response = jsonError(429, "RATE_LIMITED", "Terlalu banyak percobaan. Silakan coba lagi nanti.");
    response.headers.set("Retry-After", String(Math.max(1, Math.ceil((expires.getTime() - now) / 1000))));
    return response;
  } catch {
    return jsonError(503, "RATE_LIMIT_UNAVAILABLE", "Service temporarily unavailable.");
  }
}
