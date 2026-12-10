"use client";

import { useParams } from "next/navigation";

import GameDetailClient from "./game-detail-client";

export default function GameRoute() {
  const params = useParams<{ slug?: string }>();
  return <GameDetailClient slug={params.slug ?? ""} />;
}
