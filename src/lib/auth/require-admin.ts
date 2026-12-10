import { notFound, redirect } from "next/navigation";

﻿import { getCurrentUser, type AuthenticatedUser } from "@/lib/auth/current-user";

export async function requireAdmin(): Promise<AuthenticatedUser | null> {
  const user = await getCurrentUser();
  return user?.role === "ADMIN" ? user : null;
}

export async function requireAdminPage(destination = "/admin"): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(destination)}`);
  }
  if (user.role !== "ADMIN") {
    notFound();
  }
  return user;
}
