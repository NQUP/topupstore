import AdminOrders from "@/components/admin/admin-orders";
import { requireAdminPage } from "@/lib/auth/require-admin";

export default async function Page() {
  await requireAdminPage("/admin/orders");
  return <AdminOrders />;
}
