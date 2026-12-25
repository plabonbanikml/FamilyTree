import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import {
  createFamilyNotifications,
  resolveFamilyNotifications,
} from "@/features/notifications/server";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { vaultId } = await context.params;
    const body = await readJson(request, 2_000);
    const status = String(body.status || "").toUpperCase();
    if (status !== "ACCEPTED" && status !== "DECLINED") {
      throw new HttpError("invalidInput", 400);
    }

    const db = getPrisma();
    return db.$transaction(async (tx) => {
      const role = await tx.vaultRoleAssignment.findUnique({
        where: { vaultId_userId: { vaultId, userId } },
        include: { vault: { select: { id: true, ownerUserId: true, spaceId: true } } },
      });
      if (!role || role.role !== "BENEFICIARY") {
        throw new HttpError("notFound", 404);
      }
      const membership = await tx.membership.findUnique({
        where: {
          spaceId_userId: { spaceId: role.vault.spaceId, userId },
        },
        select: { status: true },
      });
      if (membership?.status !== "ACTIVE") {
        throw new HttpError("forbidden", 403);
      }

      await tx.vaultRoleAssignment.update({
        where: { id: role.id },
        data: {
          acceptanceStatus: status,
          acceptedAt: status === "ACCEPTED" ? new Date() : null,
        },
      });

      if (status === "DECLINED") {
        await createFamilyNotifications(tx, {
          recipientIds: [role.vault.ownerUserId],
          spaceId: role.vault.spaceId,
          kind: "VAULT_ROLE_DECLINED",
          subjectId: role.vault.id,
          actionRequired: false,
        });
      }
      await resolveFamilyNotifications(tx, {
        spaceId: role.vault.spaceId,
        kind: "VAULT_ROLE_ASSIGNED",
        subjectId: role.vault.id,
      });

      return { ok: true, acceptanceStatus: status };
    });
  });
}
