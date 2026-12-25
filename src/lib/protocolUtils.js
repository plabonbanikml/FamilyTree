import { todayIso } from "./dateUtils.js";

export function getPersonFromMembers(members, id) {
  if (!Array.isArray(members) || !id) return null;
  return members.find((person) => person.id === id || person.personId === id) || null;
}

export function isReportExpired(protocol, nowDateStr = todayIso()) {
  if (!protocol?.reportSubmitted || !protocol.expiresAt) return false;
  return nowDateStr > protocol.expiresAt;
}

export function countEligibleQuorumAcceptances(confirmations = [], isEligible) {
  return new Set(
    confirmations
      .filter((entry) => entry.status === "accepted" && isEligible(entry.personId))
      .map((entry) => entry.personId),
  ).size;
}
