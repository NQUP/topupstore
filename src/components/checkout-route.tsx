"use client";

import { useSearchParams } from "next/navigation";

import CheckoutClient from "./checkout-client";

export default function CheckoutRoute() {
  const searchParams = useSearchParams();
  return <CheckoutClient gameSlug={searchParams.get("game") ?? ""} productId={searchParams.get("product") ?? ""} />;
}
