"use client";

import { useParams } from "next/navigation";

import OrderDetailClient from "./order-detail-client";

export default function OrderRoute() {
  const params = useParams<{ id?: string }>();
  return <OrderDetailClient id={params.id ?? ""} />;
}
