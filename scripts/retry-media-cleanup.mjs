import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { retryPendingMediaCleanup } from "../src/lib/mediaCleanupQueue.js";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required for media cleanup retry.");
  process.exitCode = 1;
} else {
  const db = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL) });
  try {
    const result = await retryPendingMediaCleanup(db);
    console.log(`Media cleanup: ${result.removed} removed, ${result.referenced} still referenced, ${result.failed} failed.`);
    if (result.failed) process.exitCode = 1;
  } catch (error) {
    console.error("Media cleanup retry failed:", error);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
