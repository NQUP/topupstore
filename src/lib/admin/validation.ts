import { isRecord } from "@/lib/http";

export type AdminCategoryInput = { name: string; slug: string; description?: string; imageUrl?: string; isActive: boolean; sortOrder: number };
export type AdminGameInput = { categoryId: string; code: string; slug: string; name: string; publisher?: string; description?: string; imageUrl?: string; status: "ACTIVE" | "INACTIVE" | "MAINTENANCE"; sortOrder: number; inputSchema: { fields: Array<{ name: string; label: string; placeholder?: string; required: boolean }> } };
export type AdminProductInput = { gameId: string; sku: string; name: string; description?: string; denomination?: string; currency: string; faceValue: string; costPrice?: string | null; sellingPrice: string; status: "ACTIVE" | "INACTIVE" | "OUT_OF_STOCK" | "MAINTENANCE"; sortOrder: number };

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CODE = /^[A-Z0-9][A-Z0-9_-]{1,63}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CURRENCY = /^[A-Z]{3}$/;
const DECIMAL = /^\d+(?:\.\d{1,2})?$/;

function text(value: unknown, max: number) { return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max ? value.trim() : null; }
function optionalText(value: unknown, max: number) { return value === undefined || value === null || value === "" ? undefined : text(value, max); }
function boolean(value: unknown) { return typeof value === "boolean" ? value : null; }
function integer(value: unknown) { return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 100000 ? value : null; }
function money(value: unknown, required = true) { if (!required && (value === undefined || value === null || value === "")) return undefined; return typeof value === "string" && DECIMAL.test(value) && Number(value) >= 0 ? value : null; }
function optionalUrl(value: unknown) { const result = optionalText(value, 2048); if (result === undefined || result === null) return result; try { const url = new URL(result); return ["http:", "https:"].includes(url.protocol) ? result : null; } catch { return null; } }

export function validateCategory(value: unknown): { data: AdminCategoryInput } | { errors: Record<string, string> } {
  if (!isRecord(value)) return { errors: { body: "Request body must be an object." } };
  const name = text(value.name, 100); const slug = text(value.slug, 120); const description = optionalText(value.description, 5000); const imageUrl = optionalUrl(value.imageUrl); const isActive = boolean(value.isActive); const sortOrder = integer(value.sortOrder); const errors: Record<string, string> = {};
  if (!name) errors.name = "Name is required."; if (!slug || !SLUG.test(slug)) errors.slug = "Slug must use lowercase letters, numbers, and hyphens."; if (value.description && !description) errors.description = "Description is invalid."; if (value.imageUrl && !imageUrl) errors.imageUrl = "Image URL must be a valid http(s) URL."; if (isActive === null) errors.isActive = "isActive must be a boolean."; if (sortOrder === null) errors.sortOrder = "sortOrder must be a non-negative integer.";
  return Object.keys(errors).length || !name || !slug || isActive === null || sortOrder === null ? { errors } : { data: { name, slug, ...(description ? { description } : {}), ...(imageUrl ? { imageUrl } : {}), isActive, sortOrder } };
}

function validateInputSchema(value: unknown) {
  if (!isRecord(value) || !Array.isArray(value.fields) || value.fields.length < 1 || value.fields.length > 6) return null;
  const names = new Set<string>(); const fields: AdminGameInput["inputSchema"]["fields"] = [];
  for (const field of value.fields) { if (!isRecord(field)) return null; const name = text(field.name, 64); const label = text(field.label, 100); const placeholder = optionalText(field.placeholder, 150); const required = boolean(field.required); if (!name || !/^[A-Za-z][A-Za-z0-9_]*$/.test(name) || names.has(name) || ["constructor", "prototype", "__proto__"].includes(name) || !label || required === null) return null; names.add(name); fields.push({ name, label, ...(placeholder ? { placeholder } : {}), required }); }
  return { fields };
}

export function validateGame(value: unknown): { data: AdminGameInput } | { errors: Record<string, string> } {
  if (!isRecord(value)) return { errors: { body: "Request body must be an object." } };
  const categoryId = text(value.categoryId, 36); const code = text(value.code, 64)?.toUpperCase(); const slug = text(value.slug, 120); const name = text(value.name, 150); const publisher = optionalText(value.publisher, 150); const description = optionalText(value.description, 5000); const imageUrl = optionalUrl(value.imageUrl); const status = value.status; const sortOrder = integer(value.sortOrder); const inputSchema = validateInputSchema(value.inputSchema); const errors: Record<string, string> = {};
  if (!categoryId || !UUID.test(categoryId)) errors.categoryId = "A valid category is required."; if (!code || !CODE.test(code)) errors.code = "Code must use uppercase letters, numbers, hyphens, or underscores."; if (!slug || !SLUG.test(slug)) errors.slug = "Slug is invalid."; if (!name) errors.name = "Name is required."; if (publisher === null) errors.publisher = "Publisher is invalid."; if (description === null) errors.description = "Description is invalid."; if (imageUrl === null) errors.imageUrl = "Image URL is invalid."; if (!["ACTIVE", "INACTIVE", "MAINTENANCE"].includes(String(status))) errors.status = "Status is invalid."; if (sortOrder === null) errors.sortOrder = "sortOrder is invalid."; if (!inputSchema) errors.inputSchema = "inputSchema needs 1 to 6 valid fields.";
  return Object.keys(errors).length || !categoryId || !code || !slug || !name || !inputSchema || sortOrder === null ? { errors } : { data: { categoryId, code, slug, name, ...(publisher ? { publisher } : {}), ...(description ? { description } : {}), ...(imageUrl ? { imageUrl } : {}), status: status as AdminGameInput["status"], sortOrder, inputSchema } };
}

export function validateProduct(value: unknown): { data: AdminProductInput } | { errors: Record<string, string> } {
  if (!isRecord(value)) return { errors: { body: "Request body must be an object." } };
  const gameId = text(value.gameId, 36); const sku = text(value.sku, 100)?.toUpperCase(); const name = text(value.name, 150); const description = optionalText(value.description, 5000); const denomination = optionalText(value.denomination, 100); const currency = text(value.currency, 3)?.toUpperCase(); const faceValue = money(value.faceValue); const costPrice = value.costPrice === null ? null : money(value.costPrice, false); const sellingPrice = money(value.sellingPrice); const status = value.status; const sortOrder = integer(value.sortOrder); const errors: Record<string, string> = {};
  if (!gameId || !UUID.test(gameId)) errors.gameId = "A valid game is required."; if (!sku || !CODE.test(sku)) errors.sku = "SKU is invalid."; if (!name) errors.name = "Name is required."; if (!currency || !CURRENCY.test(currency)) errors.currency = "Currency must use a 3-letter ISO code."; if (faceValue === null) errors.faceValue = "Face value must be a non-negative decimal."; if (value.costPrice !== undefined && value.costPrice !== null && costPrice === null) errors.costPrice = "Cost price must be a non-negative decimal."; if (sellingPrice === null || Number(sellingPrice) <= 0) errors.sellingPrice = "Selling price must be greater than zero."; if (!["ACTIVE", "INACTIVE", "OUT_OF_STOCK", "MAINTENANCE"].includes(String(status))) errors.status = "Status is invalid."; if (sortOrder === null) errors.sortOrder = "sortOrder is invalid.";
  return Object.keys(errors).length || !gameId || !sku || !name || !currency || faceValue === null || faceValue === undefined || sellingPrice === null || sellingPrice === undefined || Number(sellingPrice) <= 0 || sortOrder === null ? { errors } : { data: { gameId, sku, name, ...(description ? { description } : {}), ...(denomination ? { denomination } : {}), currency, faceValue, ...(value.costPrice === null ? { costPrice: null } : costPrice !== undefined ? { costPrice } : {}), sellingPrice, status: status as AdminProductInput["status"], sortOrder } };
}
