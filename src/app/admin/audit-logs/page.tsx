import { AdminAuditLogs } from "@/components/admin/admin-operational-lists";
import { requireAdminPage } from "@/lib/auth/require-admin";
export default async function Page() {
  await requireAdminPage("/admin/audit-logs");
  return <AdminAuditLogs/>;
}
