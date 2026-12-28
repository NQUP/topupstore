import type { OrderStatus, UserRole } from "@/generated/prisma/enums";

import { isRecord } from "@/lib/http";

type ValidatedRegistration = {
  email: string;
  password: string;
  fullName?: string;
};

type ValidatedLogin = {
  email: string;
  password: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9._:-]{8,128}$/;
const PHONE_PATTERN = /^\+?[0-9][0-9 ()-]{5,30}$/;
const ORDER_NUMBER_PATTERN =
  /^(?:TS-(?:[A-HJ-NP-Z2-9]{12}|[A-Z0-9]{7})|ORD-\d{8}-[A-F0-9]{12})$/;
const FORBIDDEN_JSON_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export type ValidatedOrderLookup = {
  orderNumber: string;
  factor: { type: "email" | "phone"; value: string };
};

function getString(value: unknown, maxLength: number) {
  return typeof value === "string" && value.length <= maxLength
    ? value.trim()
    : null;
}

function validateEmail(value: unknown) {
  const email = getString(value, 255)?.toLowerCase();
  return email && EMAIL_PATTERN.test(email) ? email : null;
}

function validatePassword(value: unknown) {
  if (typeof value !== "string" || value.length < 12 || value.length > 128) {
    return null;
  }

  return value;
}

export function validateRegistration(value: unknown):
  | { data: ValidatedRegistration }
  | { errors: Record<string, string> } {
  if (!isRecord(value)) {
    return { errors: { body: "Request body must be a JSON object." } };
  }

  const email = validateEmail(value.email);
  const password = validatePassword(value.password);
  const fullName =
    value.fullName === undefined ? undefined : getString(value.fullName, 150);
  const errors: Record<string, string> = {};

  if (!email) {
    errors.email = "A valid email address is required.";
  }
  if (!password) {
    errors.password = "Password must contain 12 to 128 characters.";
  }
  if (value.fullName !== undefined && !fullName) {
    errors.fullName = "Full name must contain 1 to 150 characters.";
  }
  if (Object.keys(errors).length > 0 || !email || !password) {
    return { errors };
  }

  return { data: { email, password, fullName: fullName ?? undefined } };
}

export function validateLogin(value: unknown):
  | { data: ValidatedLogin }
  | { errors: Record<string, string> } {
  if (!isRecord(value)) {
    return { errors: { body: "Request body must be a JSON object." } };
  }

  const email = validateEmail(value.email);
  const password = validatePassword(value.password);
  const errors: Record<string, string> = {};

  if (!email) {
    errors.email = "A valid email address is required.";
  }
  if (!password) {
    errors.password = "Password must contain 12 to 128 characters.";
  }
  if (Object.keys(errors).length > 0 || !email || !password) {
    return { errors };
  }

  return { data: { email, password } };
}

export function parsePositiveInteger(value: string | null, fallback: number, maximum: number) {
  if (value === null) {
    return fallback;
  }

  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);
  return parsed >= 1 && parsed <= maximum ? parsed : null;
}

export function parseCatalogQuery(value: string | null, maxLength: number) {
  if (value === null) {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length > 0 && normalized.length <= maxLength
    ? normalized
    : null;
}

export function isPrismaKnownError(error: unknown, code: string) {
  return (
    isRecord(error) &&
    typeof error.code === "string" &&
    error.code === code
  );
}

export function isValidRole(value: string): value is UserRole {
  return ["CUSTOMER", "ADMIN", "SUPPORT", "FINANCE"].includes(value);
}
export function parseOrderStatus(value: string | null): OrderStatus | null | undefined {
  if (value === null) {
    return undefined;
  }

  const statuses: OrderStatus[] = [
    "PENDING",
    "AWAITING_PAYMENT",
    "PROCESSING",
    "COMPLETED",
    "FAILED",
    "CANCELLED",
    "EXPIRED",
    "REFUNDED",
    "PARTIALLY_REFUNDED",
  ];

  return statuses.includes(value as OrderStatus)
    ? (value as OrderStatus)
    : null;
}
export type ValidatedOrder = {
  gameProductId: string;
  customerInput: Record<string, unknown>;
  email?: string;
  phone?: string;
};

function sanitizeJsonValue(
  value: unknown,
  depth: number,
  remainingEntries: { value: number },
): unknown | null {
  if (value === null || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return value.length <= 500 ? value : null;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  if (depth >= 5 || Array.isArray(value) || !isRecord(value)) {
    return null;
  }

  const result: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const [key, nestedValue] of Object.entries(value)) {
    if (
      key.length === 0 ||
      key.length > 80 ||
      FORBIDDEN_JSON_KEYS.has(key) ||
      remainingEntries.value <= 0
    ) {
      return null;
    }

    remainingEntries.value -= 1;
    const sanitizedValue = sanitizeJsonValue(
      nestedValue,
      depth + 1,
      remainingEntries,
    );
    if (sanitizedValue === null && nestedValue !== null) {
      return null;
    }

    result[key] = sanitizedValue;
  }

  return result;
}

export function validateOrder(value: unknown):
  | { data: ValidatedOrder }
  | { errors: Record<string, string> } {
  if (!isRecord(value)) {
    return { errors: { body: "Request body must be a JSON object." } };
  }

  const gameProductId = getString(value.gameProductId, 36);
  const customerInput = sanitizeJsonValue(value.customerInput, 0, { value: 50 });
  const email = value.email === undefined ? undefined : validateEmail(value.email);
  const phone = value.phone === undefined ? undefined : getString(value.phone, 32);
  const errors: Record<string, string> = {};

  if (!gameProductId || !UUID_PATTERN.test(gameProductId)) {
    errors.gameProductId = "A valid game product ID is required.";
  }
  if (!isRecord(customerInput) || Object.keys(customerInput).length === 0) {
    errors.customerInput =
      "Customer input must be a non-empty JSON object with valid values.";
  }
  if (value.email !== undefined && !email) {
    errors.email = "A valid email address is required when provided.";
  }
  if (value.phone !== undefined && (!phone || !PHONE_PATTERN.test(phone))) {
    errors.phone = "A valid phone number is required when provided.";
  }

  if (
    Object.keys(errors).length > 0 ||
    !gameProductId ||
    !isRecord(customerInput)
  ) {
    return { errors };
  }

  return {
    data: {
      gameProductId,
      customerInput,
      email: email ?? undefined,
      phone: phone ?? undefined,
    },
  };
}

export function validateIdempotencyKey(value: string | null) {
  return value && IDEMPOTENCY_KEY_PATTERN.test(value) ? value : null;
}

export function validateOrderLookup(value: unknown):
  | { data: ValidatedOrderLookup }
  | { errors: Record<string, string> } {
  if (!isRecord(value)) {
    return { errors: { body: "Request body must be a JSON object." } };
  }

  const orderNumber = getString(value.code, 32)?.toUpperCase();
  const contact = getString(value.contact, 255);
  const errors: Record<string, string> = {};

  if (!orderNumber || !ORDER_NUMBER_PATTERN.test(orderNumber)) {
    errors.code = "Masukkan kode pesanan yang valid.";
  }

  if (!contact) {
    errors.contact = "Masukkan email atau nomor WhatsApp pemesan.";
  }

  if (contact && EMAIL_PATTERN.test(contact)) {
    if (Object.keys(errors).length > 0 || !orderNumber) {
      return { errors };
    }

    return {
      data: {
        orderNumber,
        factor: { type: "email", value: contact.toLowerCase() },
      },
    };
  }

  if (contact && contact.length <= 32 && PHONE_PATTERN.test(contact)) {
    if (Object.keys(errors).length > 0 || !orderNumber) {
      return { errors };
    }

    return {
      data: {
        orderNumber,
        factor: { type: "phone", value: contact },
      },
    };
  }

  if (contact) {
    errors.contact = "Masukkan email atau nomor WhatsApp yang valid.";
  }

  return { errors };
}

export function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}