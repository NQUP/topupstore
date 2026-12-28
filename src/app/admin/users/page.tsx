import { AdminUsers } from "@/components/admin/admin-operational-lists";
import { requireAdminPage } from "@/lib/auth/require-admin";
export default async function Page() {
  const admin = await requireAdminPage("/admin/users");
  return <AdminUsers viewerId={admin.id}/>;
}
