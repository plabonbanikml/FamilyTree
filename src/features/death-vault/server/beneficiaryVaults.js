import "server-only";
import { getPrisma } from "@/lib/prisma";
import { serializeItem } from "@/features/death-vault/server/serialize";
import { isActiveSpaceMember, syncVaultProtocolState } from "@/features/death-vault/server/protocol";

export async function listBeneficiaryVaults(userId) {
  const db = getPrisma();
  const assignments = await db.vaultRoleAssignment.findMany({
    where: { userId },
    select: { vaultId: true },
  });
  for (const a of assignments) {
    await syncVaultProtocolState(db, a.vaultId);
  }

  const roles = await db.vaultRoleAssignment.findMany({
    where: { userId },
    include: {
      vault: {
        include: {
          owner: { select: { id: true, displayName: true } },
          space: { select: { id: true, name: true } },
          releaseCase: { include: { votes: true } },
          items: {
            include: { recipients: true, attachments: true, manualVotes: true },
          },
        },
      },
    },
  });

  const now = new Date();
  const results = [];
  for (const role of roles) {
    const active = await isActiveSpaceMember(db, role.vault.spaceId, userId);
    if (!active) continue;

    const status = role.vault.releaseCase?.status || "ACTIVE";
    const isReleased = status === "RELEASED" && !role.vault.releaseCase?.disputedAt;
    const keyOk = !role.vault.requireAccessKey || Boolean(role.accessKeyVerifiedAt);

    const eligibleItems =
      role.role === "BENEFICIARY" &&
      role.acceptanceStatus === "ACCEPTED" &&
      keyOk
        ? role.vault.items
            .filter((item) =>
              item.recipients.some((r) => r.beneficiaryUserId === userId)
            )
            .filter((item) => {
              if (item.manualReleasedAt) return true;
              if (!isReleased || item.releaseRule === "NEVER") return false;
              if (item.releaseRule === "DATE") {
                return Boolean(item.releaseDate && now >= item.releaseDate);
              }
              if (item.releaseRule === "MANUAL") {
                return Boolean(item.manualReleasedAt);
              }
              return true;
            })
            .map((item) => serializeItem(item, { includeNote: true }))
        : [];

    const isAcceptedVerifier =
      role.role === "TRUSTED_VERIFIER" &&
      role.acceptanceStatus === "ACCEPTED";
    const rc = role.vault.releaseCase;

    results.push({
      vaultId: role.vault.id,
      title: role.vault.title,
      ownerName: role.vault.owner?.displayName || "Family member",
      spaceName: role.vault.space?.name || "",
      role: role.role,
      acceptanceStatus: role.acceptanceStatus,
      requireAccessKey: role.vault.requireAccessKey,
      accessKeyVerified: Boolean(role.accessKeyVerifiedAt),
      triageCompleted: Array.isArray(role.triageCompletedJson)
        ? role.triageCompletedJson
        : [],
      status,
      releaseCaseId: rc?.id || null,
      hasEvidence: isAcceptedVerifier && Boolean(rc?.evidenceStorageKey),
      ...(isAcceptedVerifier && rc
        ? {
            evidenceName: rc.evidenceName || null,
            reporterUserId: rc.reporterUserId || null,
            reportedAt: rc.reportedAt ? rc.reportedAt.toISOString() : null,
            expiresAt: rc.expiresAt ? rc.expiresAt.toISOString() : null,
            coolingEndsAt: rc.coolingEndsAt
              ? rc.coolingEndsAt.toISOString()
              : null,
            votes: (rc.votes || []).map((v) => ({
              verifierUserId: v.verifierUserId,
              decision: v.decision,
              votedAt: v.votedAt ? v.votedAt.toISOString() : null,
            })),
          }
        : {}),
      releasedItems: eligibleItems,
    });
  }
  return { vaults: results };
}

export async function closeVaultMemberAccess(tx, spaceId, userId) {
  await tx.vaultRoleAssignment.deleteMany({
    where: {
      userId,
      vault: { spaceId },
    },
  });
  await tx.vaultItemRecipient.deleteMany({
    where: {
      beneficiaryUserId: userId,
      item: { vault: { spaceId } },
    },
  });
}
