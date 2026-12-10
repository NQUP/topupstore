import { Suspense } from "react";

import OrderRoute from "@/components/orders/order-route";

export default function OrderDetailPage() { return <Suspense fallback={<div className="page-shell section-space"><div className="skeleton h-4 w-28" /><div className="mt-5 grid gap-6 lg:grid-cols-[1fr_340px]"><div className="skeleton h-100" /><div className="skeleton h-72" /></div></div>}><OrderRoute /></Suspense>; }
