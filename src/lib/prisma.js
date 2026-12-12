import "server-only";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

export function getPrisma() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  if (!globalThis.__familyTreePrisma) {
    const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
    globalThis.__familyTreePrisma = new PrismaClient({ adapter });
  }
  return globalThis.__familyTreePrisma;
}
