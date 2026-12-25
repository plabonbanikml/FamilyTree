import {
  REPORT_EXPIRY_DAYS,
  addDaysIso,
  hasQuorum,
  todayIso,
} from "../utils";

export function createMemorialLogEntry(actionKey, actor) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `log-${Date.now()}-${Math.random()}`,
    date: todayIso(),
    actionKey,
    actor,
  };
}

export function applyConsentSavedLog(curr, ownerName) {
  return {
    ...curr,
    protocol: {
      ...curr.protocol,
      auditLog: [createMemorialLogEntry("audit.consentSaved", ownerName), ...curr.protocol.auditLog],
    },
  };
}

export function applySimulatedMemorialReport(
  curr,
  { reporterId, reporterName, evidenceDraft }
) {
  const today = todayIso();
  return {
    ...curr,
    protocol: {
      ...curr.protocol,
      reportSubmitted: true,
      reporterId,
      evidence: evidenceDraft || {
        name: "Family-Report-Note.txt",
        type: "text/plain",
        size: 0,
        url: null,
      },
      reportedAt: today,
      expiresAt: addDaysIso(today, REPORT_EXPIRY_DAYS),
      confirmations: [],
      disputed: false,
      coolingStartsAt: null,
      coolingEndsAt: null,
      coolingComplete: false,
      simulatedDate: today,
      publishedAt: null,
      auditLog: [
        createMemorialLogEntry("audit.reportSubmitted", reporterName || "Family member"),
        ...curr.protocol.auditLog,
      ],
    },
  };
}

export function applySimulatedMemorialVote(
  curr,
  { personId, personName, decision }
) {
  const existingVote = (curr.protocol.confirmations || []).find(
    (e) => e.personId === personId
  );
  if (decision !== "withdraw" && existingVote?.status === decision) return curr;
  if (decision === "withdraw" && !existingVote) return curr;

  const rest = (curr.protocol.confirmations || []).filter(
    (e) => e.personId !== personId
  );
  const nextConfirmations =
    decision === "withdraw"
      ? rest
      : [...rest, { personId, status: decision, votedAt: todayIso() }];

  const prevHad = hasQuorum(
    curr.protocol.confirmations,
    curr.protocol.reporterId,
    curr.consent.verifierIds
  );
  const nextHas = hasQuorum(
    nextConfirmations,
    curr.protocol.reporterId,
    curr.consent.verifierIds
  );

  let coolingStartsAt = curr.protocol.coolingStartsAt;
  let coolingEndsAt = curr.protocol.coolingEndsAt;
  let coolingComplete = curr.protocol.coolingComplete;
  const newLogs = [
    createMemorialLogEntry(
      decision === "accepted"
        ? "audit.verifierConfirmed"
        : decision === "rejected"
          ? "audit.verifierRejected"
          : "audit.verifierWithdrawn",
      personName || personId
    ),
  ];

  if (nextHas && !prevHad) {
    const start = curr.protocol.simulatedDate || todayIso();
    coolingStartsAt = start;
    coolingEndsAt = addDaysIso(start, curr.consent.coolingDays || 7);
    coolingComplete = false;
    newLogs.unshift(createMemorialLogEntry("audit.coolingStarted", "Protocol Engine"));
  } else if (!nextHas && prevHad && !curr.protocol.coolingComplete) {
    coolingStartsAt = null;
    coolingEndsAt = null;
    coolingComplete = false;
    newLogs.unshift(createMemorialLogEntry("audit.revertedToVerifying", "Protocol Engine"));
  }

  return {
    ...curr,
    protocol: {
      ...curr.protocol,
      confirmations: nextConfirmations,
      coolingStartsAt,
      coolingEndsAt,
      coolingComplete,
      auditLog: [...newLogs, ...curr.protocol.auditLog],
    },
  };
}

export function applySimulatedMemorialPublish(curr) {
  const pubDate =
    curr.protocol.coolingEndsAt ||
    addDaysIso(
      curr.protocol.simulatedDate || todayIso(),
      curr.consent.coolingDays || 7
    );
  return {
    ...curr,
    protocol: {
      ...curr.protocol,
      coolingComplete: true,
      disputed: false,
      simulatedDate: pubDate,
      publishedAt: pubDate,
      auditLog: [
        createMemorialLogEntry("audit.memorialPublished", "Protocol Engine"),
        ...curr.protocol.auditLog,
      ],
    },
  };
}

export function applySimulatedMemorialFreeze(curr, ownerName) {
  return {
    ...curr,
    protocol: {
      ...curr.protocol,
      disputed: true,
      coolingComplete: false,
      publishedAt: null,
      auditLog: [
        createMemorialLogEntry("audit.ownerAliveFreeze", ownerName),
        ...curr.protocol.auditLog,
      ],
    },
  };
}

export function applySimulatedMemorialReset(curr, ownerName) {
  const today = todayIso();
  return {
    ...curr,
    protocol: {
      reportSubmitted: false,
      reporterId: null,
      evidence: null,
      reportedAt: null,
      expiresAt: null,
      confirmations: [],
      disputed: false,
      coolingStartsAt: null,
      coolingEndsAt: null,
      coolingComplete: false,
      simulatedDate: today,
      publishedAt: null,
      auditLog: [
        createMemorialLogEntry("audit.protocolReset", ownerName),
        ...curr.protocol.auditLog,
      ],
    },
  };
}
