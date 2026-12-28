import { isIP } from "node:net";

const LOOKUP_WINDOW_MS = 60_000;
const LOOKUP_REQUEST_LIMIT = 10;
const FAILURE_LIMIT = 5;
const FAILURE_BLOCK_MS = 15 * 60_000;
const ENTRY_TTL_MS = 15 * 60_000;

type LookupLimitEntry = {
  requests: number[];
  consecutiveFailures: number;
  blockedUntil: number;
  lastSeenAt: number;
};

// Process-local state is not shared across instances; use a shared store such as Redis in multi-instance deployments.
const lookupLimits = new Map<string, LookupLimitEntry>();
let nextCleanupAt = 0;

function getEntry(ip: string, now: number) {
  if (now >= nextCleanupAt) {
    for (const [key, entry] of lookupLimits) {
      if (now - entry.lastSeenAt >= ENTRY_TTL_MS && entry.blockedUntil <= now) {
        lookupLimits.delete(key);
      }
    }
    nextCleanupAt = now + 60_000;
  }

  let entry = lookupLimits.get(ip);
  if (!entry) {
    entry = {
      requests: [],
      consecutiveFailures: 0,
      blockedUntil: 0,
      lastSeenAt: now,
    };
    lookupLimits.set(ip, entry);
  }

  entry.lastSeenAt = now;
  return entry;
}

export function getOrderLookupClientIp(request: Request) {
  // Deploy behind a trusted proxy that overwrites these forwarding headers.
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && isIP(realIp)) {
    return realIp.toLowerCase();
  }

  const forwardedIp = request.headers
    .get("x-forwarded-for")
    ?.split(",", 1)[0]
    ?.trim();

  return forwardedIp && isIP(forwardedIp)
    ? forwardedIp.toLowerCase()
    : "unknown";
}

export function consumeOrderLookupAttempt(ip: string, now = Date.now()) {
  const entry = getEntry(ip, now);

  if (entry.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.blockedUntil - now) / 1000),
    };
  }

  if (entry.blockedUntil !== 0) {
    entry.blockedUntil = 0;
    entry.consecutiveFailures = 0;
  }

  entry.requests = entry.requests.filter(
    (timestamp) => now - timestamp < LOOKUP_WINDOW_MS,
  );
  if (entry.requests.length >= LOOKUP_REQUEST_LIMIT) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil(
          (entry.requests[0] + LOOKUP_WINDOW_MS - now) / 1000,
        ),
      ),
    };
  }

  entry.requests.push(now);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordOrderLookupFailure(ip: string, now = Date.now()) {
  const entry = lookupLimits.get(ip);
  if (!entry) {
    return;
  }

  entry.lastSeenAt = now;
  entry.consecutiveFailures += 1;
  if (entry.consecutiveFailures >= FAILURE_LIMIT) {
    entry.blockedUntil = now + FAILURE_BLOCK_MS;
  }
}

export function recordOrderLookupSuccess(ip: string, now = Date.now()) {
  const entry = lookupLimits.get(ip);
  if (!entry) {
    return;
  }

  entry.lastSeenAt = now;
  entry.consecutiveFailures = 0;
}
