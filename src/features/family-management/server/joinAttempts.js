import "server-only";
import { getPrisma } from "@/lib/prisma";
import { FamilyAccessError } from "./spaces";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_RETRIES = 3;

export async function consumeJoinAttempt(userId) {
  const db = getPrisma();
  for (let retry = 0; retry < MAX_RETRIES; retry += 1) {
    try {
      const now = new Date();
      const cutoff = new Date(now.getTime() - WINDOW_MS);
      const attempts = await db.$transaction(async (tx) => {
        const bucket = await tx.joinAttemptBucket.upsert({
          where: { userId },
          create: { userId, attempts: 1, windowStartedAt: now },
          update: { attempts: { increment: 1 } },
        });
        if (bucket.windowStartedAt <= cutoff) {
          const reset = await tx.joinAttemptBucket.update({
            where: { userId }, data: { attempts: 1, windowStartedAt: now },
          });
          return reset.attempts;
        }
        return bucket.attempts;
      });
      if (attempts > MAX_ATTEMPTS) throw new FamilyAccessError("rateLimited", 429);
      return;
    } catch (error) {
      if (["P2002", "P2034"].includes(error?.code) && retry < MAX_RETRIES - 1) continue;
      throw error;
    }
  }
}
