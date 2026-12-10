import { ProductsManager } from "@/components/admin/catalog-managers";
import { requireAdminPage } from "@/lib/auth/require-admin";

export default async function AdminProductsPage() {
  await requireAdminPage("/admin/products");
  return <ProductsManager />;
}
