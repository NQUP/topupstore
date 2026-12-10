"use client";

import { Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  CategoryChips,
  FaqSection,
  FeatureCards,
  GameGrid,
  HeroSection,
  PaymentStrip,
} from "@/components/home-sections";
import { getGames, type Game } from "@/lib/client-api";
import {
  getHomeCategory,
  type HomeCategory,
  type HomeGame,
} from "@/lib/home-catalog";

export default function Home() {
  const [games, setGames] = useState<HomeGame[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<HomeCategory | "Semua">("Semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim().toLowerCase()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    async function loadCatalog() {
      try {
        const catalog = await getGames("", 100);
        if (cancelled) return;

        const enrichedGames = catalog.map((game: Game): HomeGame => ({
          id: game.id,
          slug: game.slug,
          name: game.name,
          publisher: game.publisher,
          categoryName: game.category.name,
          categoryKey: getHomeCategory(game.category.name, game.category.slug, game.name),
          imageUrl: game.imageUrl || "/games/catalog-cover.svg",
          cover: "/games/catalog-cover.svg",
          startingPrice: game.startingPrice ? Number(game.startingPrice) : null,
        }));

        if (!cancelled) setGames(enrichedGames);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredGames = useMemo(() => {
    return games.filter((game) => {
      const matchesCategory =
        activeCategory === "Semua" || game.categoryKey === activeCategory;
      const searchableText = `${game.name} ${game.publisher ?? ""} ${game.categoryName} ${game.slug}`.toLowerCase();
      const matchesSearch = !debouncedSearch || searchableText.includes(debouncedSearch);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, debouncedSearch, games]);

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setActiveCategory("Semua");
  }

  return (
    <>
      <HeroSection />

      <section className="page-shell relative z-10 -mt-6" aria-label="Pencarian game">
        <div className="card p-3 shadow-xl shadow-slate-900/10">
          <label htmlFor="game-search" className="sr-only">Cari game</label>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4">
            <Search className="size-5 shrink-0 text-violet-700" aria-hidden="true" />
            <input
              id="game-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-12 w-full min-w-0 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-500"
              placeholder="Cari game favoritmu..."
              autoComplete="off"
            />
          </div>
        </div>
      </section>

      <section className="page-shell py-10 sm:py-12">
        <span className="eyebrow"><span aria-hidden="true">✦</span> Jelajahi</span>
        <h2 className="section-title mt-3">Kategori untuk setiap pemain</h2>
        <CategoryChips activeCategory={activeCategory} onSelect={setActiveCategory} />
      </section>

      <GameGrid
        games={filteredGames}
        loading={loading}
        error={error}
        hasFilters={Boolean(search.trim()) || activeCategory !== "Semua"}
        onReset={resetFilters}
      />
      <PaymentStrip />
      <FeatureCards />
      <FaqSection />
    </>
  );
}
