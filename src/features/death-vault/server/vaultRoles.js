import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { createFamilyNotifications } from "@/features/notifications/server";
import { assertEditableVault } from "@/features/death-vault/server/vaultPolicy";

export async function replaceVaultRoles(
  userId,
  { beneficiaryIds = [], verifierIds = [] }
) {
  const db = getPrisma();
  const cleanBen = Array.from(new Set(beneficiaryIds.filter((id) => id && id !== userId)));
  const cleanVer = Array.from(new Set(verifierIds.filter((id) => id && id !== userId)));
  const overlap = cleanBen.filter((id) => cleanVer.includes(id));
  if (overlap.length > 0) {
    throw new HttpError("roleConflict", 409);
  }

  return db.$transaction(async (tx) => {
    const vault = await tx.deathVault.findUnique({
      where: { ownerUserId: userId },
      include: { releaseCase: true, roles: true },
    });
    if (!vault) throw new HttpError("notFound", 404);
    assertEditableVault(vault);

    const allTargetIds = [...cleanBen, ...cleanVer];
    if (allTargetIds.length > 0) {
      const activeMemberships = await tx.membership.findMany({
        where: {
          spaceId: vault.spaceId,
          status: "ACTIVE",
          userId: { in: allTargetIds },
        },
        select: { userId: true },
      });
      if (activeMemberships.length !== allTargetIds.length) {
        throw new HttpError("invalidSpaceMember", 400);
      }
    }

    const existingMap = new Map(vault.roles.map((r) => [r.userId, r]));
    const removedBenIds = vault.roles
      .filter((r) => r.role === "BENEFICIARY" && !cleanBen.includes(r.userId))
      .map((r) => r.userId);

    if (removedBenIds.length > 0) {
      await tx.vaultItemRecipient.deleteMany({
        where: {
          item: { vaultId: vault.id },
          beneficiaryUserId: { in: removedBenIds },
        },
      });
    }

    await tx.vaultRoleAssignment.deleteMany({
      where: {
        vaultId: vault.id,
        userId: { notIn: allTargetIds },
      },
    });

    const newlyAssigned = [];
    for (const uid of cleanBen) {
      const prev = existingMap.get(uid);
      if (
        !prev ||
        prev.role !== "BENEFICIARY" ||
        prev.acceptanceStatus === "DECLINED"
      ) newlyAssigned.push(uid);
      await tx.vaultRoleAssignment.upsert({
        where: { vaultId_userId: { vaultId: vault.id, userId: uid } },
        create: {
          vaultId: vault.id,
          userId: uid,
          role: "BENEFICIARY",
          acceptanceStatus: "PENDING",
        },
        update: prev?.role === "BENEFICIARY" &&
          prev.acceptanceStatus !== "DECLINED"
          ? { role: "BENEFICIARY" }
          : {
              role: "BENEFICIARY",
              acceptanceStatus: "PENDING",
              acceptedAt: null,
              accessKeyVerifiedAt: null,
            },
      });
    }
    for (const uid of cleanVer) {
      const prev = existingMap.get(uid);
      if (
        !prev ||
        prev.role !== "TRUSTED_VERIFIER" ||
        prev.acceptanceStatus === "DECLINED"
      ) newlyAssigned.push(uid);
      await tx.vaultRoleAssignment.upsert({
        where: { vaultId_userId: { vaultId: vault.id, userId: uid } },
        create: {
          vaultId: vault.id,
          userId: uid,
          role: "TRUSTED_VERIFIER",
          acceptanceStatus: "PENDING",
        },
        update: prev?.role === "TRUSTED_VERIFIER" &&
          prev.acceptanceStatus !== "DECLINED"
          ? { role: "TRUSTED_VERIFIER" }
          : {
              role: "TRUSTED_VERIFIER",
              acceptanceStatus: "PENDING",
              acceptedAt: null,
              accessKeyVerifiedAt: null,
            },
      });
    }

    if (newlyAssigned.length) {
      await createFamilyNotifications(tx, {
        recipientIds: newlyAssigned,
        spaceId: vault.spaceId,
        kind: "VAULT_ROLE_ASSIGNED",
        subjectId: vault.id,
        actionRequired: true,
      });
    }

    return { ok: true, beneficiaryIds: cleanBen, verifierIds: cleanVer };
  });
}
