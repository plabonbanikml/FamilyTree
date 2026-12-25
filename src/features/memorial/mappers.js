import { todayIso } from "../../lib/dateUtils.js";

export function mapMemorialPayload(
  payload,
  today = todayIso()
) {
  if (!payload?.memorialCreated || !payload.memorial) {
    return null;
  }
  const m = payload.memorial;
  const pr = m.passingReport;
  const stage = String(m.stage || "ACTIVE").toUpperCase();

  return {
    version: 1,
    profileId: m.id,
    memorialCreated: true,
    stage: stage.toLowerCase(),
    spaceId: m.spaceId,
    spaceName: m.spaceName || "",
    displayName: m.displayName || "",
    portrait: m.portraitUrl || null,
    epitaph: m.epitaph || "",
    items: (Array.isArray(m.entries) ? m.entries : []).map((entry) => ({
      id: entry.id,
      category: String(entry.category || "NOTES").toLowerCase(),
      title: entry.title,
      year: entry.year || "",
      summary: entry.summary,
      visibility: String(entry.visibility || "PRIVATE").toLowerCase(),
      allowAi: Boolean(entry.allowAi),
      media: Array.isArray(entry.media) ? entry.media : [],
      updatedAt: entry.updatedAt ? entry.updatedAt.slice(0, 10) : today,
    })),
    consent: {
      publishMemorial: Boolean(m.publishMemorial),
      autoPostToFamily: Boolean(m.autoPostToFamily),
      allowAiCompanion: Boolean(m.allowAiCompanion),
      farewellHeadline: m.farewellHeadline || "",
      audience: String(m.audience || "FAMILY").toLowerCase(),
      inviteToken: m.inviteToken || "",
      coolingDays: m.coolingDays || 7,
      verifierIds: (Array.isArray(m.verifiers) ? m.verifiers : []).map(
        (verifier) => verifier.userId
      ),
    },
    protocol: {
      reportSubmitted:
        Boolean(pr?.reportedAt) ||
        stage === "VERIFYING" ||
        stage === "COOLING" ||
        stage === "PUBLISHED",
      reporterId: pr?.reporterUserId || null,
      evidence: pr?.evidenceName
        ? { name: pr.evidenceName, type: "", size: 0, url: null }
        : null,
      reportedAt: pr?.reportedAt ? pr.reportedAt.slice(0, 10) : null,
      expiresAt: pr?.expiresAt ? pr.expiresAt.slice(0, 10) : null,
      confirmations: (pr?.votes || []).map((vote) => ({
        personId: vote.verifierUserId,
        status: String(vote.decision || "ACCEPTED").toLowerCase(),
        votedAt: vote.votedAt ? vote.votedAt.slice(0, 10) : today,
      })),
      disputed: stage === "FROZEN",
      coolingStartsAt: null,
      coolingEndsAt: pr?.coolingEndsAt ? pr.coolingEndsAt.slice(0, 10) : null,
      coolingComplete: stage === "PUBLISHED",
      publishedAt: m.publishedAt ? m.publishedAt.slice(0, 10) : null,
      simulatedDate: today,
      auditLog: (Array.isArray(m.auditEvents) ? m.auditEvents : []).map((event) => ({
        id: event.id,
        date: event.createdAt ? event.createdAt.slice(0, 10) : today,
        actionKey: event.actionKey,
        actor: event.actorName || "System",
      })),
    },
    candlesByUser:
      m.candlesByUser && typeof m.candlesByUser === "object"
        ? m.candlesByUser
        : {},
    tributes: Array.isArray(m.tributes) ? m.tributes : [],
  };
}
