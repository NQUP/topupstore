export type HomeCategory = "MOBA" | "Battle Royale" | "RPG" | "Voucher";

export type HomeGame = {
  id: string;
  slug: string;
  name: string;
  publisher: string | null;
  categoryName: string;
  categoryKey: HomeCategory | null;
  imageUrl: string;
  cover: string;
  startingPrice: number | null;
  badge?: string;
};

export const HOME_CATEGORIES: HomeCategory[] = [
  "MOBA",
  "Battle Royale",
  "RPG",
  "Voucher",
];

export function getHomeCategory(categoryName: string, categorySlug: string, gameName = ""): HomeCategory | null {
  const value = `${categoryName} ${categorySlug} ${gameName}`.toLowerCase();
  if (/\bmoba\b|multiplayer online battle/.test(value)) return "MOBA";
  if (/battle.?royale|survival|free fire|pubg/.test(value)) return "Battle Royale";
  if (/\brpg\b|role.?playing|genshin|honkai/.test(value)) return "RPG";
  if (/voucher|wallet|roblox|valorant/.test(value)) return "Voucher";
  return null;
}
