import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { verifyAccessKey } from "@/lib/vaultCrypto";
import {
  createFamilyNotifications,
  resolveFamilyNotifications,
} from "@/features/notifications/server";
import { serializeItem } from "@/features/death-vault/server/serialize";
import { isActiveSpaceMember, syncVaultProtocolState } from "@/features/death-vault/server/protocol";

async function requireBeneficiaryRole(
  db,
  vaultId,
  userId,
  {
    requireAccepted = false,
    allowedRoles = ["BENEFICIARY"],
    vaultSelect = { id: true, spaceId: true },
  } = {}
) {
  const role = await db.vaultRoleAssignment.findUnique({
    where: { vaultId_userId: { vaultId, userId } },
    include: { vault: { select: vaultSelect } },
  });
  if (
    !role ||
    !allowedRoles.includes(role.role) ||
    (requireAccepted && role.acceptanceStatus !== "ACCEPTED")
  ) {
    throw new HttpError("notFound", 404);
  }
  if (!(await isActiveSpaceMember(db, role.vault.spaceId, userId))) {
    throw new HttpError("forbidden", 403);
  }
  return role;
}

export async function respondToBeneficiaryAssignment(userId, vaultId, rawStatus) {
  const status = String(rawStatus || "").toUpperCase();
  if (status !== "ACCEPTED" && status !== "DECLINED") {
    throw new HttpError("invalidInput", 400);
  }

  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const role = await requireBeneficiaryRole(tx, vaultId, userId, {
      requireAccepted: false,
      allowedRoles: ["BENEFICIARY", "TRUSTED_VERIFIER"],
      vaultSelect: { id: true, ownerUserId: true, spaceId: true },
    });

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
}

export async function verifyBeneficiaryAccessKey(userId, vaultId, accessKey) {
  const db = getPrisma();
  const role = await requireBeneficiaryRole(db, vaultId, userId, {
    requireAccepted: true,
    vaultSelect: { id: true, accessKeyHash: true, spaceId: true },
  });
  if (!verifyAccessKey(accessKey, role.vault.accessKeyHash)) {
    throw new HttpError("invalidAccessKey", 403);
  }
  await db.vaultRoleAssignment.update({
    where: { id: role.id },
    data: { accessKeyVerifiedAt: new Date() },
  });
  return { ok: true, verified: true };
}

export async function updateBeneficiaryTriage(userId, vaultId, completedSteps) {
  const steps = Array.isArray(completedSteps)
    ? completedSteps.map((s) => String(s).slice(0, 64)).slice(0, 50)
    : [];

  const db = getPrisma();
  const role = await requireBeneficiaryRole(db, vaultId, userId, {
    requireAccepted: true,
    vaultSelect: { spaceId: true },
  });
  await db.vaultRoleAssignment.update({
    where: { id: role.id },
    data: { triageCompletedJson: steps },
  });
  return { ok: true, completedSteps: steps };
}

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

    const assignedItemCount =
      role.role === "BENEFICIARY"
        ? role.vault.items.filter((item) =>
            item.recipients.some((r) => r.beneficiaryUserId === userId)
          ).length
        : 0;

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
      assignedItemCount,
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
