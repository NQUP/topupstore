import { CategoriesManager } from "@/components/admin/catalog-managers";
import { requireAdminPage } from "@/lib/auth/require-admin";

export default async function AdminCategoriesPage() {
  await requireAdminPage("/admin/categories");
  return <CategoriesManager />;
}
