import { Suspense } from "react";

import CheckoutRoute from "@/components/checkout-route";

export default function CheckoutPage() {
  return <Suspense fallback={<div className="page-shell section-space"><div className="skeleton h-7 w-44" /><div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]"><div className="skeleton h-100" /><div className="skeleton h-72" /></div></div>}><CheckoutRoute /></Suspense>;
}
