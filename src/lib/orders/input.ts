import { createHash } from "node:crypto";

const forbidden = new Set(["__proto__", "constructor", "prototype"]);

export function validatePlayerInput(schema: unknown, supplied: Record<string, unknown>) {
  const defaultFields = [{ name: "playerId", required: true }];
  const raw = typeof schema === "object" && schema !== null && "fields" in schema
    ? schema.fields : defaultFields;
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 6) return null;
  const fields = new Map<string, boolean>();
  for (const field of raw) {
    const name = typeof field === "string" ? field : field?.name;
    if (typeof name !== "string" || !/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(name) || forbidden.has(name) || fields.has(name)) return null;
    fields.set(name, typeof field === "string" || field.required !== false);
  }
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(supplied)) {
    if (!fields.has(key) || typeof value !== "string" || value.length > 500) return null;
    if (value.trim()) result[key] = value.trim();
  }
  for (const [key, required] of fields) if (required && !result[key]) return null;
  return Object.keys(result).length ? result : null;
}

export function orderFingerprint(input: { gameProductId: string; customerInput: Record<string, unknown>; email?: string; phone?: string }) {
  const canonical = (value: unknown): unknown => {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => [key, canonical(v)]));
    }
    return typeof value === "string" ? value.trim() : value;
  };
  return createHash("sha256").update(JSON.stringify(canonical(input))).digest("hex");
}
