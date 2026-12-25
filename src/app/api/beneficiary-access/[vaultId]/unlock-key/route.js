import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { verifyAccessKey } from "@/lib/vaultCrypto";

export async function POST(request, context) {
  return protectedJson(async (userId) => {
    const { vaultId } = await context.params;
    const body = await readJson(request, 2_000);
    const db = getPrisma();
    const role = await db.vaultRoleAssignment.findUnique({
      where: { vaultId_userId: { vaultId, userId } },
      include: {
        vault: {
          select: { id: true, accessKeyHash: true, spaceId: true },
        },
      },
    });
    if (
      !role ||
      role.role !== "BENEFICIARY" ||
      role.acceptanceStatus !== "ACCEPTED"
    ) {
      throw new HttpError("notFound", 404);
    }
    const membership = await db.membership.findUnique({
      where: {
        spaceId_userId: {
          spaceId: role.vault.spaceId,
          userId,
        },
      },
      select: { status: true },
    });
    if (membership?.status !== "ACTIVE") {
      throw new HttpError("forbidden", 403);
    }
    if (!verifyAccessKey(body.accessKey, role.vault.accessKeyHash)) {
      throw new HttpError("invalidAccessKey", 403);
    }
    await db.vaultRoleAssignment.update({
      where: { id: role.id },
      data: { accessKeyVerifiedAt: new Date() },
    });
    return { ok: true, verified: true };
  });
}
