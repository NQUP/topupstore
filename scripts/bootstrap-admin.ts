import { loadEnvConfig } from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient, UserRole } from "../src/generated/prisma/client";

class AccountNotFoundError extends Error {
  constructor() {
    super("Account not found. Register the account before running this command.");
    this.name = "AccountNotFoundError";
  }
}

async function main() {
  loadEnvConfig(process.cwd());

  const args = process.argv.slice(2);
  if (args.length !== 1 || !args[0].trim()) {
    throw new Error("Usage: npm run admin:promote -- <email>");
  }

  const email = args[0].trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Provide a valid email address.");
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const account = await prisma.$transaction(async (transaction) => {
      const existing = await transaction.user.findUnique({
        where: { email },
        select: { id: true, email: true, role: true },
      });

      if (!existing) {
        throw new AccountNotFoundError();
      }

      if (existing.role === UserRole.ADMIN) {
        return { email: existing.email, role: existing.role };
      }

      const updated = await transaction.user.update({
        where: { id: existing.id },
        data: { role: UserRole.ADMIN },
        select: { email: true, role: true },
      });

      return updated;
    });

    console.log(`Admin role confirmed for ${account.email}. Role: ${account.role}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Admin bootstrap failed.");
  process.exitCode = 1;
});
