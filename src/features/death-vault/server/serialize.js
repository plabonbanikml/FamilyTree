import "server-only";
import { toIsoDate } from "@/lib/dateUtils";
import { decryptVaultNote } from "@/lib/vaultCrypto";

export function serializeItem(item, { includeNote = true } = {}) {
  return {
    id: item.id,
    vaultId: item.vaultId,
    title: item.title,
    category: item.category,
    priority: item.priority,
    note: includeNote
      ? decryptVaultNote({
          noteCiphertext: item.noteCiphertext,
          noteIv: item.noteIv,
          noteAuthTag: item.noteAuthTag,
        })
      : null,
    releaseRule: item.releaseRule,
    releaseDate: toIsoDate(item.releaseDate),
    manualReleasedAt: item.manualReleasedAt ? item.manualReleasedAt.toISOString() : null,
    beneficiaries: (item.recipients || []).map((r) => r.beneficiaryUserId),
    attachments: (item.attachments || []).map((a) => ({
      id: a.id,
      originalName: a.originalName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      createdAt: a.createdAt.toISOString(),
    })),
    manualVotesCount: (item.manualVotes || []).length,
    updatedAt: item.updatedAt.toISOString(),
  };
}

export function serializeVault(vault, { unlocked = true, spaceAccessLost = false } = {}) {
  const rc = vault.releaseCase;
  return {
    id: vault.id,
    ownerUserId: vault.ownerUserId,
    spaceId: vault.spaceId,
    spaceName: vault.space?.name || "",
    spaceAccessLost,
    title: vault.title,
    hasPin: Boolean(vault.pinHash),
    locked: Boolean(vault.pinHash) && !unlocked,
    pinFailedAttempts: vault.pinFailedAttempts,
    pinLockedUntil: vault.pinLockedUntil ? vault.pinLockedUntil.toISOString() : null,
    accessKeyHint: vault.accessKeyHint,
    requireAccessKey: vault.requireAccessKey,
    heartbeatDays: vault.heartbeatDays,
    lastCheckInAt: vault.lastCheckInAt.toISOString(),
    coolingDays: vault.coolingDays,
    revision: vault.revision,
    status: rc?.status || "ACTIVE",
    releaseCase: rc
      ? {
          id: rc.id,
          status: rc.status,
          reporterUserId: rc.reporterUserId,
          evidenceName: rc.evidenceName,
          hasEvidence: Boolean(rc.evidenceStorageKey),
          reportedAt: rc.reportedAt ? rc.reportedAt.toISOString() : null,
          expiresAt: rc.expiresAt ? rc.expiresAt.toISOString() : null,
          coolingStartsAt: rc.coolingStartsAt ? rc.coolingStartsAt.toISOString() : null,
          coolingEndsAt: rc.coolingEndsAt ? rc.coolingEndsAt.toISOString() : null,
          releasedAt: rc.releasedAt ? rc.releasedAt.toISOString() : null,
          disputedAt: rc.disputedAt ? rc.disputedAt.toISOString() : null,
          disputeReason: rc.disputeReason || "",
          votes: (rc.votes || []).map((v) => ({
            verifierUserId: v.verifierUserId,
            decision: v.decision,
            note: v.note || "",
            votedAt: v.votedAt.toISOString(),
          })),
        }
      : null,
    roles: (vault.roles || []).map((r) => ({
      userId: r.userId,
      name: r.user?.displayName || "Family member",
      role: r.role,
      acceptanceStatus: r.acceptanceStatus,
      acceptedAt: r.acceptedAt ? r.acceptedAt.toISOString() : null,
      accessKeyVerifiedAt: r.accessKeyVerifiedAt
        ? r.accessKeyVerifiedAt.toISOString()
        : null,
    })),
    items: (vault.items || []).map((item) =>
      serializeItem(item, { includeNote: unlocked || !vault.pinHash })
    ),
    auditLogs: (vault.auditLogs || []).map((log) => ({
      id: log.id,
      actorUserId: log.actorUserId,
      actorName: log.actor?.displayName || "System",
      actionKey: log.actionKey,
      detail: log.detail,
      createdAt: log.createdAt.toISOString(),
    })),
  };
}

