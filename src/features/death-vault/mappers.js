import { createEmptyVaultState, todayIso } from "@/features/death-vault/utils";

export function makeVaultAudit(actionKey, actor) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `log-${Date.now()}-${Math.random()}`,
    date: todayIso(),
    actionKey,
    actor,
  };
}

export function mapApiVaultToUiState(payload, transientAccessKey = "") {
  if (!payload?.vaultCreated || !payload.vault) {
    return createEmptyVaultState();
  }
  const v = payload.vault;
  const rc = v.releaseCase;
  const roles = Array.isArray(v.roles) ? v.roles : [];
  const beneficiaryIds = roles
    .filter((r) => r.role === "BENEFICIARY")
    .map((r) => r.userId);
  const trustedVerifierIds = roles
    .filter((r) => r.role === "TRUSTED_VERIFIER")
    .map((r) => r.userId);

  const acceptances = {};
  const accessKeyVerified = {};
  for (const r of roles) {
    acceptances[r.userId] = String(r.acceptanceStatus || "PENDING").toLowerCase();
    if (r.accessKeyVerifiedAt) accessKeyVerified[r.userId] = true;
  }

  const items = (Array.isArray(v.items) ? v.items : []).map((item) => ({
    id: item.id,
    title: item.title,
    category: String(item.category || "LETTERS").toLowerCase(),
    priority: String(item.priority || "KEEPSAKE").toLowerCase(),
    note: item.note ?? "",
    rule: String(item.releaseRule || "VERIFIED").toLowerCase(),
    releaseDate: item.releaseDate || "",
    manualReleasedAt: item.manualReleasedAt
      ? item.manualReleasedAt.slice(0, 10)
      : null,
    beneficiaries: Array.isArray(item.beneficiaries) ? item.beneficiaries : [],
    attachments: (Array.isArray(item.attachments) ? item.attachments : []).map(
      (a) => ({
        id: a.id,
        name: a.originalName,
        type: a.mimeType,
        size: a.sizeBytes,
        url: `/api/death-vault/attachments/${a.id}`,
      })
    ),
    updatedAt: item.updatedAt ? item.updatedAt.slice(0, 10) : todayIso(),
  }));

  const status = rc?.status || v.status || "ACTIVE";
  return {
    version: 3,
    vaultId: v.id,
    vaultCreated: true,
    spaceId: v.spaceId,
    spaceName: v.spaceName || "",
    spaceAccessLost: Boolean(v.spaceAccessLost),
    vaultTitle: v.title || "",
    hasPin: Boolean(v.hasPin),
    locked: Boolean(v.locked),
    pin: v.hasPin ? "••••" : null,
    pinFailedAttempts: v.pinFailedAttempts || 0,
    pinLockedUntil: v.pinLockedUntil || null,
    accessKey: transientAccessKey || v.accessKeyHint || "",
    accessKeyHint: v.accessKeyHint || "",
    requireAccessKey: Boolean(v.requireAccessKey),
    heartbeatDays: v.heartbeatDays || 90,
    lastCheckIn: v.lastCheckInAt ? v.lastCheckInAt.slice(0, 10) : null,
    coolingDays: v.coolingDays || 7,
    items,
    beneficiaryIds,
    trustedVerifierIds,
    acceptances,
    accessKeyVerified,
    triageByUser: {},
    protocol: {
      reportSubmitted: Boolean(rc?.reportedAt) || status === "VERIFYING" || status === "COOLING" || status === "RELEASED",
      reporterId: rc?.reporterUserId || null,
      evidence: rc?.evidenceName ? { name: rc.evidenceName, type: "", size: 0, url: null } : null,
      reportedAt: rc?.reportedAt ? rc.reportedAt.slice(0, 10) : null,
      expiresAt: rc?.expiresAt ? rc.expiresAt.slice(0, 10) : null,
      confirmations: (rc?.votes || []).map((vote) => ({
        personId: vote.verifierUserId,
        status: String(vote.decision || "ACCEPTED").toLowerCase(),
        votedAt: vote.votedAt ? vote.votedAt.slice(0, 10) : todayIso(),
      })),
      disputed: status === "FROZEN" || Boolean(rc?.disputedAt),
      disputeReason: rc?.disputeReason || "",
      coolingStartsAt: rc?.coolingStartsAt ? rc.coolingStartsAt.slice(0, 10) : null,
      coolingEndsAt: rc?.coolingEndsAt ? rc.coolingEndsAt.slice(0, 10) : null,
      coolingComplete: status === "RELEASED",
      manualItemVotes: {},
      simulatedDate: todayIso(),
      auditLog: (Array.isArray(v.auditLogs) ? v.auditLogs : []).map((log) => ({
        id: log.id,
        date: log.createdAt ? log.createdAt.slice(0, 10) : todayIso(),
        actionKey: log.actionKey,
        actor: log.actorName || "System",
      })),
    },
  };
}

