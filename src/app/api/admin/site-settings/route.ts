import { isAdminResponse, requireAdminApi } from "@/lib/admin/api";
import { jsonError, jsonSuccess } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const admin = await requireAdminApi(); if (isAdminResponse(admin)) return admin;
  try {
    const setting = await prisma.siteSetting.findFirst({ where: { key: "site_info" }, select: { value: true } });
    return jsonSuccess({ settings: setting?.value || { name: "TopupStore", support_email: "support@topupstore.com", support_phone: "", support_url: "" } });
  } catch { return jsonError(500, "SITE_SETTINGS_FAILED", "Unable to load site settings."); }
}
