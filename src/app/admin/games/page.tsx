import { GamesManager } from "@/components/admin/catalog-managers";
import { requireAdminPage } from "@/lib/auth/require-admin";

export default async function AdminGamesPage() {
  await requireAdminPage("/admin/games");
  return <GamesManager />;
}
