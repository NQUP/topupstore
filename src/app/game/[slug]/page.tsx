import { Suspense } from "react";

import GameRoute from "@/components/game-route";

export default function GamePage() { return <Suspense fallback={<div className="page-shell section-space"><div className="skeleton h-4 w-28" /><div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]"><div className="skeleton h-80" /><div className="skeleton h-72" /></div></div>}><GameRoute /></Suspense>; }
