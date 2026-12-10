import { cookies } from "next/headers";

import type { UserRole } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

import { verifySessionToken } from "./session";

export type AuthenticatedUser = {
  id: string;
  email: string;
  role: UserRole;
};

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("topupstore_session")?.value;

  if (!token) {
    return null;
  }

  const payload = verifySessionToken(token);

  if (!payload) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      lastLoginAt: true,
    },
  });

  if (!user || user.status !== "ACTIVE") {
    return null;
  }

  if (
    user.lastLoginAt &&
    user.lastLoginAt.getTime() > (payload.iat + 1) * 1000
  ) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}

export function hasRole(
  user: AuthenticatedUser,
  allowedRoles: readonly UserRole[],
) {
  return allowedRoles.includes(user.role);
}