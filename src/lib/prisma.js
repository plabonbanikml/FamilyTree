import "server-only";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { retryPendingMediaCleanup } from "@/lib/mediaCleanupQueue";

const MEDIA_CLEANUP_INTERVAL_MS = 10 * 60 * 1000;

export function getPrisma() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  if (!globalThis.__familyTreePrisma) {
    const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
    globalThis.__familyTreePrisma = new PrismaClient({ adapter });
  }
  if (!globalThis.__familyTreeMediaCleanupTimer) {
    globalThis.__familyTreeMediaCleanupTimer = setInterval(async () => {
      if (globalThis.__familyTreeMediaCleanupRunning) return;
      globalThis.__familyTreeMediaCleanupRunning = true;
      try {
        const result = await retryPendingMediaCleanup(globalThis.__familyTreePrisma);
        if (result.failed) console.error(`Media cleanup retry left ${result.failed} failed file(s).`);
      } catch (error) {
        console.error("Media cleanup retry failed:", error);
      } finally {
        globalThis.__familyTreeMediaCleanupRunning = false;
      }
    }, MEDIA_CLEANUP_INTERVAL_MS);
    globalThis.__familyTreeMediaCleanupTimer.unref?.();
  }
  return globalThis.__familyTreePrisma;
}
