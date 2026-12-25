import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { encryptVaultNote } from "@/lib/vaultCrypto";
import { serializeItem } from "@/features/death-vault/server/serialize";
import { removePrivateVaultFile, queuePrivateVaultFiles } from "@/features/death-vault/server/attachments";
import { isActiveSpaceMember } from "@/features/death-vault/server/protocol";
import { assertEditableVault } from "@/features/death-vault/server/vaultPolicy";

export async function createVaultItem(userId, input) {
  const db = getPrisma();
  const vault = await db.deathVault.findUnique({
    where: { ownerUserId: userId },
    include: { releaseCase: true, roles: true },
  });
  if (!vault) throw new HttpError("notFound", 404);
  assertEditableVault(vault);

  const title = String(input.title || "").trim().slice(0, 160);
  if (!title) throw new HttpError("invalidInput", 400);

  const validBenIds = new Set(
    vault.roles.filter((r) => r.role === "BENEFICIARY").map((r) => r.userId)
  );
  const beneficiaries =
    input.releaseRule === "NEVER"
      ? []
      : Array.from(
          new Set(
            (Array.isArray(input.beneficiaries) ? input.beneficiaries : []).filter(
              (id) => validBenIds.has(id)
            )
          )
        );

  const enc = encryptVaultNote(input.note || "");
  const created = await db.vaultItem.create({
    data: {
      vaultId: vault.id,
      title,
      category: String(input.category || "LETTERS").toUpperCase(),
      priority: String(input.priority || "KEEPSAKE").toUpperCase(),
      ...enc,
      releaseRule: String(input.releaseRule || "VERIFIED").toUpperCase(),
      releaseDate: input.releaseDate ? new Date(input.releaseDate) : null,
      recipients: {
        create: beneficiaries.map((beneficiaryUserId) => ({ beneficiaryUserId })),
      },
    },
    include: { recipients: true, attachments: true, manualVotes: true },
  });

  return serializeItem(created, { includeNote: true });
}

export async function updateVaultItem(userId, itemId, input) {
  const db = getPrisma();
  const item = await db.vaultItem.findUnique({
    where: { id: itemId },
    include: { vault: { include: { releaseCase: true, roles: true } } },
  });
  if (!item || item.vault.ownerUserId !== userId) throw new HttpError("notFound", 404);
  assertEditableVault(item.vault);

  const data = { revision: { increment: 1 } };
  if (typeof input.title === "string" && input.title.trim()) {
    data.title = input.title.trim().slice(0, 160);
  }
  if (input.category) data.category = String(input.category).toUpperCase();
  if (input.priority) data.priority = String(input.priority).toUpperCase();
  if (input.releaseRule) data.releaseRule = String(input.releaseRule).toUpperCase();
  if (input.releaseDate !== undefined) {
    data.releaseDate = input.releaseDate ? new Date(input.releaseDate) : null;
  }
  if (input.note !== undefined) {
    Object.assign(data, encryptVaultNote(input.note));
  }

  const updated = await db.$transaction(async (tx) => {
    if (Array.isArray(input.beneficiaries)) {
      const validBenIds = new Set(
        item.vault.roles
          .filter((r) => r.role === "BENEFICIARY")
          .map((r) => r.userId)
      );
      const nextRule = data.releaseRule || item.releaseRule;
      const beneficiaries =
        nextRule === "NEVER"
          ? []
          : Array.from(
              new Set(input.beneficiaries.filter((id) => validBenIds.has(id)))
            );
      await tx.vaultItemRecipient.deleteMany({ where: { itemId } });
      if (beneficiaries.length) {
        await tx.vaultItemRecipient.createMany({
          data: beneficiaries.map((beneficiaryUserId) => ({
            itemId,
            beneficiaryUserId,
          })),
        });
      }
    }
    return tx.vaultItem.update({
      where: { id: itemId },
      data,
      include: { recipients: true, attachments: true, manualVotes: true },
    });
  });

  return serializeItem(updated, { includeNote: true });
}

export async function deleteVaultItem(userId, itemId) {
  const db = getPrisma();
  const item = await db.vaultItem.findUnique({
    where: { id: itemId },
    include: {
      vault: { include: { releaseCase: true } },
      attachments: { select: { storageKey: true } },
    },
  });
  if (!item || item.vault.ownerUserId !== userId) throw new HttpError("notFound", 404);
  assertEditableVault(item.vault);

  await queuePrivateVaultFiles(item.attachments.map((a) => a.storageKey));
  await db.vaultItem.delete({ where: { id: itemId } });
  await Promise.all(
    item.attachments.map((a) => removePrivateVaultFile(a.storageKey))
  );
  return { deleted: true };
}

export async function approveManualRelease(actorUserId, itemId) {
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    const item = await tx.vaultItem.findUnique({
      where: { id: itemId },
      include: {
        vault: { include: { releaseCase: true, roles: true } },
        manualVotes: true,
      },
    });
    if (!item) throw new HttpError("notFound", 404);
    const now = new Date();

    if (item.vault.ownerUserId === actorUserId) {
      await tx.vaultItem.update({
        where: { id: itemId },
        data: { manualReleasedAt: now },
      });
      await tx.vaultAuditLog.create({
        data: {
          vaultId: item.vault.id,
          actorUserId,
          actionKey: "audit.manualOwnerReleased",
        },
      });
      return { released: true, manualReleasedAt: now.toISOString() };
    }

    if ((item.vault.releaseCase?.status || "ACTIVE") !== "RELEASED") {
      throw new HttpError("forbidden", 403);
    }
    const isVerifier = item.vault.roles.some(
      (r) =>
        r.userId === actorUserId &&
        r.role === "TRUSTED_VERIFIER" &&
        r.acceptanceStatus === "ACCEPTED"
    );
    if (!isVerifier || !(await isActiveSpaceMember(tx, item.vault.spaceId, actorUserId))) {
      throw new HttpError("forbidden", 403);
    }

    await tx.vaultManualReleaseVote.upsert({
      where: { itemId_verifierUserId: { itemId, verifierUserId: actorUserId } },
      create: { itemId, verifierUserId: actorUserId, votedAt: now },
      update: { votedAt: now },
    });
    const [voteRows, verifierRoles, activeMemberships] = await Promise.all([
      tx.vaultManualReleaseVote.findMany({
        where: { itemId },
        select: { verifierUserId: true },
      }),
      tx.vaultRoleAssignment.findMany({
        where: {
          vaultId: item.vault.id,
          role: "TRUSTED_VERIFIER",
          acceptanceStatus: "ACCEPTED",
        },
        select: { userId: true },
      }),
      tx.membership.findMany({
        where: {
          spaceId: item.vault.spaceId,
          status: "ACTIVE",
        },
        select: { userId: true },
      }),
    ]);
    const eligibleVerifierIds = new Set(verifierRoles.map((r) => r.userId));
    const activeUserIds = new Set(activeMemberships.map((m) => m.userId));
    const voteCount = new Set(
      voteRows
        .map((vote) => vote.verifierUserId)
        .filter(
          (verifierUserId) =>
            eligibleVerifierIds.has(verifierUserId) &&
            activeUserIds.has(verifierUserId)
        )
    ).size;
    if (voteCount >= 2 && !item.manualReleasedAt) {
      await tx.vaultItem.update({
        where: { id: itemId },
        data: { manualReleasedAt: now },
      });
    }
    return { votes: voteCount, released: voteCount >= 2 || Boolean(item.manualReleasedAt) };
  });
}
