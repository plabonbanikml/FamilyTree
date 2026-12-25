import "server-only";
import {
  createFamilyNotifications,
  resolveFamilyNotifications,
} from "@/features/notifications/server";
import {
  removePrivateVaultFile,
  queuePrivateVaultFiles,
} from "@/features/death-vault/server/attachments";

export const REPORT_EXPIRY_DAYS = 30;
export const REPORT_COOLDOWN_DAYS = 7;

export async function countActiveAcceptedVerifiers(tx, vault, releaseCase) {
  if (!releaseCase) return 0;
  const acceptedVotes = (releaseCase.votes || []).filter(
    (v) => v.decision === "ACCEPTED" && v.verifierUserId !== releaseCase.reporterUserId
  );
  if (acceptedVotes.length === 0) return 0;

  const verifierUserIds = acceptedVotes.map((v) => v.verifierUserId);
  const [roles, memberships] = await Promise.all([
    tx.vaultRoleAssignment.findMany({
      where: {
        vaultId: vault.id,
        role: "TRUSTED_VERIFIER",
        acceptanceStatus: "ACCEPTED",
        userId: { in: verifierUserIds },
      },
      select: { userId: true },
    }),
    tx.membership.findMany({
      where: {
        spaceId: vault.spaceId,
        status: "ACTIVE",
        userId: { in: verifierUserIds },
      },
      select: { userId: true },
    }),
  ]);
  const roleSet = new Set(roles.map((r) => r.userId));
  const activeSet = new Set(memberships.map((m) => m.userId));
  return new Set(verifierUserIds.filter((id) => roleSet.has(id) && activeSet.has(id))).size;
}

/**
 * Lazy atomic transition (Q26 & dead-lock expiry guard):
 * - COOLING -> RELEASED when coolingEndsAt has elapsed and not disputed
 * - VERIFYING -> ACTIVE when 30-day expiresAt has elapsed without quorum
 */
export async function syncVaultProtocolState(db, vaultId) {
  const now = new Date();
  let staleEvidenceKey = null;

  await db.$transaction(
    async (tx) => {
      const vault = await tx.deathVault.findUnique({
        where: { id: vaultId },
        include: {
          roles: true,
          releaseCase: { include: { votes: true } },
        },
      });
      if (!vault || !vault.releaseCase) return;
      const rc = vault.releaseCase;

      if (
        rc.status === "COOLING" &&
        !rc.disputedAt &&
        rc.coolingEndsAt &&
        now >= rc.coolingEndsAt
      ) {
        const quorumCount = await countActiveAcceptedVerifiers(tx, vault, rc);
        if (quorumCount < 2) {
          await tx.vaultReleaseCase.update({
            where: { id: rc.id },
            data: {
              status: "VERIFYING",
              coolingStartsAt: null,
              coolingEndsAt: null,
              revision: { increment: 1 },
            },
          });
          await tx.vaultAuditLog.create({
            data: {
              vaultId: vault.id,
              actionKey: "audit.quorumLost",
            },
          });
          return;
        }
        await tx.vaultReleaseCase.update({
          where: { id: rc.id },
          data: {
            status: "RELEASED",
            releasedAt: now,
            revision: { increment: 1 },
          },
        });
        await tx.vaultAuditLog.create({
          data: {
            vaultId: vault.id,
            actionKey: "audit.vaultReleased",
            detail: { releasedAt: now.toISOString() },
          },
        });
        await resolveFamilyNotifications(tx, {
          spaceId: vault.spaceId,
          kind: "VAULT_PASSING_REPORTED",
          subjectId: vault.id,
        });
        const recipientIds = vault.roles
          .filter((r) => r.role === "BENEFICIARY" && r.acceptanceStatus === "ACCEPTED")
          .map((r) => r.userId);
        if (recipientIds.length) {
          await createFamilyNotifications(tx, {
            recipientIds,
            spaceId: vault.spaceId,
            kind: "VAULT_RELEASED",
            subjectId: vault.id,
            actionRequired: false,
          });
        }
        return;
      }

      if (rc.status === "VERIFYING" && rc.expiresAt && now >= rc.expiresAt) {
        staleEvidenceKey = rc.evidenceStorageKey || null;
        if (staleEvidenceKey) await queuePrivateVaultFiles([staleEvidenceKey]);
        await tx.vaultVerificationVote.deleteMany({
          where: { releaseCaseId: rc.id },
        });
        await tx.vaultReleaseCase.update({
          where: { id: rc.id },
          data: {
            status: "ACTIVE",
            reporterUserId: null,
            evidenceName: null,
            evidenceStorageKey: null,
            reportedAt: null,
            expiresAt: null,
            coolingStartsAt: null,
            coolingEndsAt: null,
            revision: { increment: 1 },
          },
        });
        await tx.vaultAuditLog.create({
          data: {
            vaultId: vault.id,
            actionKey: "audit.reportExpired",
          },
        });
        await resolveFamilyNotifications(tx, {
          spaceId: vault.spaceId,
          kind: "VAULT_PASSING_REPORTED",
          subjectId: vault.id,
        });
      }
    },
    { isolationLevel: "Serializable" }
  );

  if (staleEvidenceKey) {
    await removePrivateVaultFile(staleEvidenceKey);
  }
}
