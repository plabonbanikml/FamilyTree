// Pure domain logic for Death Vault & Beneficiary Access.
// Zero mock data, React, DOM, or browser APIs so every rule stays unit-testable.

export const MAX_ATTACHMENTS_PER_ITEM = 5;
export const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024;
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCKOUT_MS = 15 * 60 * 1000;
export const REPORT_EXPIRY_DAYS = 30;
export const ALLOWED_ATTACHMENT_ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp";

export const VAULT_CATEGORIES = [
  "letters",
  "wishes",
  "property",
  "financial",
  "digital",
  "instructions",
  "memories",
];

export const VAULT_TEMPLATES = [
  {
    id: "tpl-letter",
    category: "letters",
    priority: "keepsake",
    rule: "verified",
    titleKey: "templates.letter.title",
    noteKey: "templates.letter.note",
  },
  {
    id: "tpl-wishes",
    category: "wishes",
    priority: "immediate",
    rule: "verified",
    titleKey: "templates.wishes.title",
    noteKey: "templates.wishes.note",
  },
  {
    id: "tpl-property",
    category: "property",
    priority: "estate",
    rule: "verified",
    titleKey: "templates.property.title",
    noteKey: "templates.property.note",
  },
  {
    id: "tpl-financial",
    category: "financial",
    priority: "estate",
    rule: "verified",
    titleKey: "templates.financial.title",
    noteKey: "templates.financial.note",
  },
  {
    id: "tpl-digital",
    category: "digital",
    priority: "immediate",
    rule: "manual",
    titleKey: "templates.digital.title",
    noteKey: "templates.digital.note",
  },
];

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(dateStr, days) {
  const base = dateStr ? new Date(`${dateStr}T00:00:00Z`) : new Date();
  if (Number.isNaN(base.getTime())) return todayIso();
  base.setUTCDate(base.getUTCDate() + Number(days || 0));
  return base.toISOString().slice(0, 10);
}

export function daysBetweenIso(fromStr, toStr) {
  const from = new Date(`${fromStr}T00:00:00Z`);
  const to = new Date(`${toStr}T00:00:00Z`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return 0;
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

export function generateAccessKey() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const block = () =>
    Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `FT-VAULT-${block()}-${block()}-${block()}`;
}

export function maskAccessKey(key) {
  if (!key || typeof key !== "string") return "";
  const parts = key.split("-");
  if (parts.length < 5) return key;
  return `${parts[0]}-${parts[1]}-••••-••••-${parts[parts.length - 1]}`;
}

export function getInitials(name) {
  if (!name || typeof name !== "string") return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getShortName(name) {
  if (!name || typeof name !== "string") return "";
  return name.trim().split(/\s+/)[0] || name;
}

export function getPersonFromMembers(members, id) {
  if (!Array.isArray(members) || !id) return null;
  return members.find((person) => person.id === id || person.personId === id) || null;
}

export function normalizeAttachments(item) {
  if (!item) return [];
  if (Array.isArray(item.attachments)) return item.attachments;
  if (item.file) return [item.file];
  return [];
}

export function createEmptyVaultState(ownerName = "") {
  const today = todayIso();
  return {
    version: 3,
    vaultCreated: false,
    spaceId: "",
    spaceName: "",
    vaultTitle: ownerName ? `${ownerName}'s Legacy Vault` : "",
    pin: null,
    pinFailedAttempts: 0,
    pinLockedUntil: null,
    accessKey: "",
    accessKeyHint: "",
    requireAccessKey: false,
    heartbeatDays: 90,
    lastCheckIn: null,
    coolingDays: 7,
    items: [],
    beneficiaryIds: [],
    trustedVerifierIds: [],
    acceptances: {},
    accessKeyVerified: {},
    triageByUser: {},
    protocol: {
      reportSubmitted: false,
      reporterId: null,
      evidence: null,
      reportedAt: null,
      expiresAt: null,
      confirmations: [],
      disputed: false,
      disputeReason: "",
      coolingStartsAt: null,
      coolingEndsAt: null,
      coolingComplete: false,
      manualItemVotes: {},
      simulatedDate: today,
      auditLog: [],
    },
  };
}

export function isReportExpired(protocol, nowDateStr = todayIso()) {
  if (!protocol?.reportSubmitted || !protocol.expiresAt) return false;
  return nowDateStr > protocol.expiresAt;
}

export function isHeartbeatOverdue(state, nowDateStr = todayIso()) {
  if (!state?.lastCheckIn || !state.heartbeatDays) return false;
  return daysBetweenIso(state.lastCheckIn, nowDateStr) >= state.heartbeatDays;
}

export function isEligibleQuorumVerifier(personId, reporterId, trustedVerifierIds = [], beneficiaryIds = []) {
  if (!personId) return false;
  if (!trustedVerifierIds.includes(personId)) return false;
  if (reporterId && personId === reporterId) return false;
  // Conflict-of-interest safeguard (Q2/Q11): beneficiaries cannot vote toward quorum.
  if (beneficiaryIds.includes(personId)) return false;
  return true;
}

export function getAcceptedQuorumCount(confirmations = [], reporterId = null, trustedVerifierIds = [], beneficiaryIds = []) {
  return new Set(
    confirmations
      .filter(
        (entry) =>
          entry.status === "accepted" &&
          isEligibleQuorumVerifier(entry.personId, reporterId, trustedVerifierIds, beneficiaryIds),
      )
      .map((entry) => entry.personId),
  ).size;
}

export function quorumStatus(confirmations = [], reporterId = null, trustedVerifierIds = [], beneficiaryIds = []) {
  return getAcceptedQuorumCount(confirmations, reporterId, trustedVerifierIds, beneficiaryIds) >= 2;
}

export function getManualItemVoteCount(itemId, manualItemVotes = {}, trustedVerifierIds = [], beneficiaryIds = []) {
  const votes = manualItemVotes?.[itemId];
  if (!Array.isArray(votes)) return 0;
  return new Set(
    votes.filter(
      (voterId) => trustedVerifierIds.includes(voterId) && !beneficiaryIds.includes(voterId),
    ),
  ).size;
}

export function isManualItemApproved(state, item) {
  if (!item || item.rule !== "manual") return true;
  if (item.manualReleasedAt) return true;
  return (
    getManualItemVoteCount(
      item.id,
      state?.protocol?.manualItemVotes,
      state?.trustedVerifierIds || [],
      state?.beneficiaryIds || [],
    ) >= 2
  );
}

// Q6: No separate Reviewer role. Release requires >= 2 independent active Trusted Verifier
// confirmations (excluding reporter & beneficiaries) + cooling window elapsed + not frozen.
export function getProtocolStage(state) {
  const protocol = state?.protocol || {};
  const trustedVerifierIds = state?.trustedVerifierIds || [];
  const beneficiaryIds = state?.beneficiaryIds || [];

  if (protocol.disputed) return "frozen";
  if (!protocol.reportSubmitted) return "active";
  if (isReportExpired(protocol, protocol.simulatedDate || todayIso())) return "active";

  const hasQuorum = quorumStatus(
    protocol.confirmations,
    protocol.reporterId,
    trustedVerifierIds,
    beneficiaryIds,
  );
  if (!hasQuorum) return "verifying";

  const simDate = protocol.simulatedDate || todayIso();
  const coolingFinished =
    Boolean(protocol.coolingComplete) ||
    (Boolean(protocol.coolingEndsAt) && simDate >= protocol.coolingEndsAt);

  if (!coolingFinished) return "cooling";
  return "released";
}

export function canRelease({ stage, disputed, now, rule, releaseDate, manualApproved }) {
  if (stage !== "released" || disputed || rule === "never") return false;
  // Q18: Date-locked items ONLY unlock after RELEASED AND target date reached.
  if (rule === "date" && releaseDate && now < releaseDate) return false;
  // Q13: Manual items require living Owner release OR 2nd quorum of Trusted Verifiers.
  if (rule === "manual" && !manualApproved) return false;
  return true;
}

export function isVaultLockedByReport(state) {
  const stage = getProtocolStage(state);
  return stage === "verifying" || stage === "cooling";
}

export function computeReadiness(state) {
  const items = state?.items || [];
  const beneficiaryIds = state?.beneficiaryIds || [];
  const trustedVerifierIds = state?.trustedVerifierIds || [];

  const independentVerifierCount = trustedVerifierIds.filter(
    (id) => !beneficiaryIds.includes(id),
  ).length;
  const unassignedCount = items.filter(
    (item) => item.rule !== "never" && (!Array.isArray(item.beneficiaries) || item.beneficiaries.length === 0),
  ).length;

  const checks = [
    {
      key: "hasLetters",
      done: items.some((item) => item.category === "letters" || item.category === "wishes"),
    },
    {
      key: "hasEstateDocs",
      done: items.some((item) => item.category === "property" || item.category === "financial"),
    },
    {
      key: "hasBeneficiaries",
      done: beneficiaryIds.length >= 1 && unassignedCount === 0,
    },
    {
      key: "hasQuorum",
      done: independentVerifierCount >= 2,
    },
    {
      key: "hasHeartbeat",
      done: Boolean(state?.lastCheckIn) && Number(state?.heartbeatDays) > 0,
    },
  ];
  const completed = checks.filter((c) => c.done).length;
  const percent = Math.round((completed / checks.length) * 100);
  return { checks, completed, total: checks.length, percent, unassignedCount, independentVerifierCount };
}

export function getBeneficiaryItems(state, beneficiaryId) {
  const items = state?.items || [];
  const assigned = items.filter(
    (item) => Array.isArray(item.beneficiaries) && item.beneficiaries.includes(beneficiaryId),
  );
  const stage = getProtocolStage(state);
  const accepted = state?.acceptances?.[beneficiaryId] === "accepted";
  const now = state?.protocol?.simulatedDate || todayIso();
  const keyVerified = !state?.requireAccessKey || Boolean(state?.accessKeyVerified?.[beneficiaryId]);

  const eligibleAfterRelease = assigned.filter((item) => {
    if (!accepted || item.rule === "never") return false;
    if (stage !== "released" || state?.protocol?.disputed) return false;
    return true;
  });

  const pendingDateItems = eligibleAfterRelease.filter(
    (item) => item.rule === "date" && item.releaseDate && now < item.releaseDate,
  );

  const pendingManualItems = eligibleAfterRelease.filter(
    (item) => item.rule === "manual" && !isManualItemApproved(state, item),
  );

  const releasedUnlocked = assigned.filter((item) =>
    accepted &&
    canRelease({
      stage,
      disputed: Boolean(state?.protocol?.disputed),
      now,
      rule: item.rule,
      releaseDate: item.releaseDate || "",
      manualApproved: isManualItemApproved(state, item),
    }),
  );

  const requiresKeyUnlock = Boolean(state?.requireAccessKey) && stage === "released" && accepted && !keyVerified;
  const released = requiresKeyUnlock ? [] : releasedUnlocked;

  return {
    assigned,
    released,
    releasedCountBeforeKey: releasedUnlocked.length,
    pendingDateItems,
    pendingManualItems,
    stage,
    accepted,
    requiresKeyUnlock,
    keyVerified,
  };
}
