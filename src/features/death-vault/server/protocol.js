import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import {
  createFamilyNotifications,
  resolveFamilyNotifications,
} from "@/features/notifications/server";
import {
  removePrivateVaultFile,
  queuePrivateVaultFiles,
  savePrivateVaultFile,
} from "@/features/death-vault/server/attachments";

export const REPORT_EXPIRY_DAYS = 30;
export const REPORT_COOLDOWN_DAYS = 7;

export async function isActiveSpaceMember(tx, spaceId, userId) {
  const m = await tx.membership.findUnique({
    where: { spaceId_userId: { spaceId, userId } },
    select: { status: true },
  });
  return m?.status === "ACTIVE";
}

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

export async function submitPassingReport(reporterUserId, { vaultId, file }) {
  const db = getPrisma();
  const savedFile = file ? await savePrivateVaultFile(file) : null;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + REPORT_EXPIRY_DAYS * 86400000);

  try {
    const result = await db.$transaction(
      async (tx) => {
        const vault = await tx.deathVault.findUnique({
          where: { id: vaultId },
          include: { roles: true, releaseCase: true },
        });
        if (!vault) throw new HttpError("notFound", 404);
        if (vault.ownerUserId === reporterUserId) {
          throw new HttpError("ownerCannotReportSelf", 403);
        }
        if (!(await isActiveSpaceMember(tx, vault.spaceId, reporterUserId))) {
          throw new HttpError("forbidden", 403);
        }
        const cooldown = await tx.vaultReportCooldown.findUnique({
          where: {
            vaultId_reporterUserId: { vaultId: vault.id, reporterUserId },
          },
        });
        if (cooldown && cooldown.cooldownUntil > now) {
          throw new HttpError("reportCooldownActive", 429);
        }
        const status = vault.releaseCase?.status || "ACTIVE";
        if (status !== "ACTIVE") {
          throw new HttpError("reportAlreadyActive", 409);
        }

        const rc = await tx.vaultReleaseCase.upsert({
          where: { vaultId: vault.id },
          create: {
            vaultId: vault.id,
            status: "VERIFYING",
            reporterUserId,
            evidenceName: savedFile?.originalName || null,
            evidenceStorageKey: savedFile?.storageKey || null,
            reportedAt: now,
            expiresAt,
          },
          update: {
            status: "VERIFYING",
            reporterUserId,
            evidenceName: savedFile?.originalName || null,
            evidenceStorageKey: savedFile?.storageKey || null,
            reportedAt: now,
            expiresAt,
            coolingStartsAt: null,
            coolingEndsAt: null,
            releasedAt: null,
            disputedAt: null,
            disputeReason: null,
            revision: { increment: 1 },
          },
        });

        await tx.vaultVerificationVote.deleteMany({
          where: { releaseCaseId: rc.id },
        });

        await tx.vaultAuditLog.create({
          data: {
            vaultId: vault.id,
            actorUserId: reporterUserId,
            actionKey: "audit.reportSubmitted",
          },
        });

        const verifierIds = vault.roles
          .filter(
            (r) =>
              r.role === "TRUSTED_VERIFIER" &&
              r.acceptanceStatus === "ACCEPTED"
          )
          .map((r) => r.userId);
        const activeVerifiers = await tx.membership.findMany({
          where: {
            spaceId: vault.spaceId,
            status: "ACTIVE",
            userId: { in: verifierIds },
          },
          select: { userId: true },
        });
        const activeVerifierIds = new Set(
          activeVerifiers.map((membership) => membership.userId)
        );
        const notifyIds = Array.from(
          new Set([
            vault.ownerUserId,
            ...verifierIds.filter((id) => activeVerifierIds.has(id)),
          ])
        );
        await createFamilyNotifications(tx, {
          recipientIds: notifyIds,
          spaceId: vault.spaceId,
          kind: "VAULT_PASSING_REPORTED",
          subjectId: vault.id,
          actionRequired: true,
          expiresAt,
        });

        return { releaseCaseId: rc.id, status: rc.status, expiresAt };
      },
      { isolationLevel: "Serializable" }
    );
    return result;
  } catch (err) {
    if (savedFile) await removePrivateVaultFile(savedFile.storageKey);
    throw err;
  }
}

export async function voteOnVaultReport(
  verifierUserId,
  { vaultId, decision, note = null }
) {
  if (!["ACCEPTED", "REJECTED", "WITHDRAW"].includes(decision)) {
    throw new HttpError("invalidInput", 400);
  }
  const db = getPrisma();
  const now = new Date();

  return db.$transaction(
    async (tx) => {
      const vault = await tx.deathVault.findUnique({
        where: { id: vaultId },
        include: {
          roles: true,
          releaseCase: { include: { votes: true } },
        },
      });
      if (!vault || !vault.releaseCase) throw new HttpError("notFound", 404);
      const rc = vault.releaseCase;
      if (rc.status !== "VERIFYING" && rc.status !== "COOLING") {
        throw new HttpError("invalidTransition", 409);
      }
      if (!(await isActiveSpaceMember(tx, vault.spaceId, verifierUserId))) {
        throw new HttpError("forbidden", 403);
      }
      const role = vault.roles.find(
        (r) =>
          r.userId === verifierUserId &&
          r.role === "TRUSTED_VERIFIER" &&
          r.acceptanceStatus === "ACCEPTED"
      );
      if (!role) throw new HttpError("forbidden", 403);
      if (rc.reporterUserId === verifierUserId) {
        throw new HttpError("reporterCannotVerify", 403);
      }

      if (decision === "WITHDRAW") {
        await tx.vaultVerificationVote.deleteMany({
          where: { releaseCaseId: rc.id, verifierUserId },
        });
      } else {
        await tx.vaultVerificationVote.upsert({
          where: {
            releaseCaseId_verifierUserId: {
              releaseCaseId: rc.id,
              verifierUserId,
            },
          },
          create: {
            releaseCaseId: rc.id,
            verifierUserId,
            decision,
            note: note ? String(note).slice(0, 300) : null,
            votedAt: now,
          },
          update: {
            decision,
            note: note ? String(note).slice(0, 300) : null,
            votedAt: now,
          },
        });
      }

      const refreshedCase = await tx.vaultReleaseCase.findUnique({
        where: { id: rc.id },
        include: { votes: true },
      });
      const quorumCount = await countActiveAcceptedVerifiers(
        tx,
        vault,
        refreshedCase
      );

      let nextStatus = rc.status;
      let coolingStartsAt = rc.coolingStartsAt;
      let coolingEndsAt = rc.coolingEndsAt;
      if (quorumCount >= 2 && rc.status === "VERIFYING") {
        nextStatus = "COOLING";
        coolingStartsAt = now;
        coolingEndsAt = new Date(
          now.getTime() + (vault.coolingDays || 7) * 86400000
        );
        await resolveFamilyNotifications(tx, {
          spaceId: vault.spaceId,
          kind: "VAULT_PASSING_REPORTED",
          subjectId: vault.id,
        });
      } else if (quorumCount < 2 && rc.status === "COOLING") {
        nextStatus = "VERIFYING";
        coolingStartsAt = null;
        coolingEndsAt = null;
      }

      await tx.vaultReleaseCase.update({
        where: { id: rc.id },
        data: {
          status: nextStatus,
          coolingStartsAt,
          coolingEndsAt,
          revision: { increment: 1 },
        },
      });
      await tx.vaultAuditLog.create({
        data: {
          vaultId: vault.id,
          actorUserId: verifierUserId,
          actionKey:
            decision === "ACCEPTED"
              ? "audit.verifierConfirmed"
              : decision === "REJECTED"
                ? "audit.verifierRejected"
                : "audit.verifierWithdrawn",
        },
      });

      return {
        status: nextStatus,
        quorumCount,
        coolingEndsAt: coolingEndsAt ? coolingEndsAt.toISOString() : null,
      };
    },
    { isolationLevel: "Serializable" }
  );
}

export async function disputeOrResetVault(
  ownerUserId,
  { action = "freeze", reason = "" }
) {
  const db = getPrisma();
  const now = new Date();
  let evidenceToRemove = null;

  const result = await db.$transaction(
    async (tx) => {
      const vault = await tx.deathVault.findUnique({
        where: { ownerUserId },
        include: { releaseCase: true },
      });
      if (!vault) throw new HttpError("notFound", 404);
      const rc = vault.releaseCase;

      if (action === "clear") {
        if (rc) {
          evidenceToRemove = rc.evidenceStorageKey || null;
          if (evidenceToRemove) await queuePrivateVaultFiles([evidenceToRemove]);
          if (rc.reporterUserId) {
            await tx.vaultReportCooldown.upsert({
              where: {
                vaultId_reporterUserId: {
                  vaultId: vault.id,
                  reporterUserId: rc.reporterUserId,
                },
              },
              create: {
                vaultId: vault.id,
                reporterUserId: rc.reporterUserId,
                cooldownUntil: new Date(
                  now.getTime() + REPORT_COOLDOWN_DAYS * 86400000
                ),
              },
              update: {
                cooldownUntil: new Date(
                  now.getTime() + REPORT_COOLDOWN_DAYS * 86400000
                ),
              },
            });
          }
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
              releasedAt: null,
              disputedAt: null,
              disputeReason: null,
              revision: { increment: 1 },
            },
          });
        }
        await tx.deathVault.update({
          where: { id: vault.id },
          data: { lastCheckInAt: now, heartbeatAlertSentAt: null },
        });
        await tx.vaultAuditLog.create({
          data: {
            vaultId: vault.id,
            actorUserId: ownerUserId,
            actionKey: "audit.protocolReset",
          },
        });
        return { status: "ACTIVE" };
      }

      // Freeze / "I am alive"
      await tx.vaultReleaseCase.upsert({
        where: { vaultId: vault.id },
        create: {
          vaultId: vault.id,
          status: "FROZEN",
          disputedAt: now,
          disputeReason: String(reason || "").slice(0, 300) || null,
        },
        update: {
          status: "FROZEN",
          disputedAt: now,
          disputeReason: String(reason || "").slice(0, 300) || null,
          coolingStartsAt: null,
          coolingEndsAt: null,
          releasedAt: null,
          revision: { increment: 1 },
        },
      });
      await tx.deathVault.update({
        where: { id: vault.id },
        data: { lastCheckInAt: now, heartbeatAlertSentAt: null },
      });
      await tx.vaultAuditLog.create({
        data: {
          vaultId: vault.id,
          actorUserId: ownerUserId,
          actionKey: "audit.ownerAliveFreeze",
        },
      });
      return { status: "FROZEN" };
    },
    { isolationLevel: "Serializable" }
  );

  if (evidenceToRemove) {
    await removePrivateVaultFile(evidenceToRemove);
  }
  return result;
}
