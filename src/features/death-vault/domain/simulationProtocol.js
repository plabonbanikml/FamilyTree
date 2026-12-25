import {
  REPORT_EXPIRY_DAYS,
  addDaysIso,
  quorumStatus,
  todayIso,
} from "../utils";

export function createSimulationLogEntry(actionKey, actor) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `log-${Date.now()}-${Math.random()}`,
    date: todayIso(),
    actionKey,
    actor,
  };
}

export function applySimulatedReport(current, { reporterId, reporterName, evidenceFile }) {
  const today = todayIso();
  return {
    ...current,
    reportSubmitted: true,
    reporterId,
    reportedAt: today,
    expiresAt: addDaysIso(today, REPORT_EXPIRY_DAYS),
    evidence: evidenceFile || {
      name: "Family-Report-Note.txt",
      type: "text/plain",
      size: 0,
      url: null,
    },
    confirmations: [],
    disputed: false,
    coolingStartsAt: null,
    coolingEndsAt: null,
    coolingComplete: false,
    simulatedDate: today,
    auditLog: [
      createSimulationLogEntry("audit.reportSubmitted", reporterName || "Family member"),
      ...current.auditLog,
    ],
  };
}

export function applySimulatedVerifierVote(
  current,
  { personId, personName, decision, trustedVerifierIds, beneficiaryIds, coolingDays }
) {
  const rest = (current.confirmations || []).filter(
    (entry) => entry.personId !== personId
  );
  const nextConfirmations =
    decision === "withdraw"
      ? rest
      : [...rest, { personId, status: decision, votedAt: todayIso() }];

  const nextHasQuorum = quorumStatus(
    nextConfirmations,
    current.reporterId,
    trustedVerifierIds,
    beneficiaryIds
  );
  const prevHadQuorum = quorumStatus(
    current.confirmations,
    current.reporterId,
    trustedVerifierIds,
    beneficiaryIds
  );

  let coolingStartsAt = current.coolingStartsAt;
  let coolingEndsAt = current.coolingEndsAt;
  let coolingComplete = current.coolingComplete;
  const newLogs = [];

  const actionKey =
    decision === "accepted"
      ? "audit.verifierConfirmed"
      : decision === "rejected"
        ? "audit.verifierRejected"
        : "audit.verifierWithdrawn";
  newLogs.push(createSimulationLogEntry(actionKey, personName || personId));

  if (nextHasQuorum && !prevHadQuorum) {
    const start = current.simulatedDate || todayIso();
    coolingStartsAt = start;
    coolingEndsAt = addDaysIso(start, coolingDays);
    coolingComplete = false;
    newLogs.unshift(createSimulationLogEntry("audit.coolingStarted", "Protocol Engine"));
  } else if (!nextHasQuorum && prevHadQuorum && !current.coolingComplete) {
    coolingStartsAt = null;
    coolingEndsAt = null;
    coolingComplete = false;
    newLogs.unshift(createSimulationLogEntry("audit.revertedToVerifying", "Protocol Engine"));
  }

  return {
    ...current,
    confirmations: nextConfirmations,
    coolingStartsAt,
    coolingEndsAt,
    coolingComplete,
    auditLog: [...newLogs, ...current.auditLog],
  };
}

export function applySimulatedCoolingRelease(current, { coolingDays }) {
  const releaseDate =
    current.coolingEndsAt ||
    addDaysIso(current.simulatedDate || todayIso(), coolingDays);
  return {
    ...current,
    coolingComplete: true,
    disputed: false,
    simulatedDate: releaseDate,
    auditLog: [
      createSimulationLogEntry("audit.releasedToBeneficiaries", "Protocol Engine"),
      ...current.auditLog,
    ],
  };
}

export function applySimulatedManualVote(current, { itemId, verifierId, verifierName }) {
  const map = { ...(current.manualItemVotes || {}) };
  const existing = Array.isArray(map[itemId]) ? map[itemId] : [];
  const hasVoted = existing.includes(verifierId);
  const nextVotes = hasVoted
    ? existing.filter((id) => id !== verifierId)
    : [...existing, verifierId];
  map[itemId] = nextVotes;
  return {
    ...current,
    manualItemVotes: map,
    auditLog: [
      createSimulationLogEntry(
        hasVoted ? "audit.manualVoteWithdrawn" : "audit.manualVoteApproved",
        verifierName || verifierId
      ),
      ...current.auditLog,
    ],
  };
}

export function applySimulatedAliveFreeze(current, { ownerName }) {
  return {
    ...current,
    disputed: true,
    coolingComplete: false,
    auditLog: [
      createSimulationLogEntry("audit.ownerAliveFreeze", ownerName),
      ...current.auditLog,
    ],
  };
}
