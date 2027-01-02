import "server-only";

export function serializeEntry(entry) {
  return {
    id: entry.id,
    category: entry.category,
    title: entry.title,
    year: entry.year || "",
    summary: entry.summary,
    visibility: entry.visibility,
    allowAi: entry.allowAi,
    sortOrder: entry.sortOrder,
    media: (entry.media || []).map((m) => ({
      id: m.id,
      kind: m.kind,
      fileName: m.fileName,
      mimeType: m.mimeType,
      sizeBytes: m.sizeBytes,
      url: `/api/memorial/media/${m.id}`,
    })),
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
  };
}

export function serializeProfile(profile, fallbackPortraitUrl = null) {
  return {
    id: profile.id,
    ownerUserId: profile.ownerUserId,
    spaceId: profile.spaceId,
    spaceName: profile.space?.name || "",
    displayName: profile.displayName,
    portraitUrl: profile.portraitUrl || fallbackPortraitUrl || null,
    epitaph: profile.epitaph || "",
    farewellHeadline: profile.farewellHeadline || "",
    publishMemorial: profile.publishMemorial,
    autoPostToFamily: profile.autoPostToFamily,
    allowAiCompanion: profile.allowAiCompanion,
    audience: profile.audience,
    inviteToken: profile.inviteToken || null,
    coolingDays: profile.coolingDays,
    stage: profile.stage,
    publishedAt: profile.publishedAt ? profile.publishedAt.toISOString() : null,
    verifiers: (profile.verifiers || []).map((v) => ({
      userId: v.userId,
      name: v.user?.displayName || "Family member",
      status: v.status,
      appointedAt: v.appointedAt.toISOString(),
    })),
    entries: (profile.entries || []).map(serializeEntry),
    passingReport: profile.passingReport
      ? {
          id: profile.passingReport.id,
          status: profile.passingReport.status,
          reporterUserId: profile.passingReport.reporterUserId,
          evidenceName: profile.passingReport.evidenceName,
          reportedAt: profile.passingReport.reportedAt?.toISOString() || null,
          expiresAt: profile.passingReport.expiresAt?.toISOString() || null,
          coolingEndsAt: profile.passingReport.coolingEndsAt?.toISOString() || null,
          votes: (profile.passingReport.votes || []).map((v) => ({
            verifierUserId: v.verifierUserId,
            decision: v.decision,
            votedAt: v.votedAt.toISOString(),
          })),
        }
      : null,
    auditEvents: (profile.auditEvents || []).map((a) => ({
      id: a.id,
      actorName: a.actor?.displayName || "System",
      actionKey: a.actionKey,
      createdAt: a.createdAt.toISOString(),
    })),
    candlesByUser: Object.fromEntries(
      (profile.candles || []).map((candle) => [candle.userId, true])
    ),
    tributes: (profile.tributes || []).map((tribute) => ({
      id: tribute.id,
      authorId: tribute.authorUserId,
      authorName: tribute.author?.displayName || "Family member",
      relationLabel: tribute.relationLabel || "",
      message: tribute.message,
      createdAt: tribute.createdAt.toISOString(),
    })),
  };
}

