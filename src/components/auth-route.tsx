"use client";

import { useSearchParams } from "next/navigation";

import AuthForm from "./auth-form";

export default function AuthRoute({ mode }: { mode: "login" | "register" }) {
  const searchParams = useSearchParams();
  return <AuthForm mode={mode} nextPath={searchParams.get("next") ?? undefined} />;
}
