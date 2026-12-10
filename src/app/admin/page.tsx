import AdminOverview from "@/components/admin/admin-overview";
import { requireAdminPage } from "@/lib/auth/require-admin";

export default async function AdminPage() {
  await requireAdminPage("/admin");
  return <AdminOverview />;
}
