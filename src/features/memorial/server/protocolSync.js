import "server-only";

export const REPORT_EXPIRY_DAYS = 30;

export async function countActiveMemorialAccepted(tx, profile, report) {
  if (!report) return 0;
  const accepted = (report.votes || []).filter(
    (v) => v.decision === "ACCEPTED" && v.verifierUserId !== report.reporterUserId
  );
  if (!accepted.length) return 0;
  const ids = accepted.map((v) => v.verifierUserId);
  const [verifiers, memberships] = await Promise.all([
    tx.memorialVerifier.findMany({
      where: { profileId: profile.id, status: "ACTIVE", userId: { in: ids } },
      select: { userId: true },
    }),
    tx.membership.findMany({
      where: { spaceId: profile.spaceId, status: "ACTIVE", userId: { in: ids } },
      select: { userId: true },
    }),
  ]);
  const vSet = new Set(verifiers.map((v) => v.userId));
  const mSet = new Set(memberships.map((m) => m.userId));
  return new Set(ids.filter((id) => vSet.has(id) && mSet.has(id))).size;
}

export async function loadMemorialProtocolProfiles(db, userId, spaceIds) {
  return db.memorialProfile.findMany({
    where: {
      spaceId: { in: spaceIds },
      ownerUserId: { not: userId },
      publishMemorial: true,
      stage: { in: ["ACTIVE", "VERIFYING", "COOLING"] },
    },
    select: {
      id: true,
      ownerUserId: true,
      spaceId: true,
      displayName: true,
      stage: true,
      publishMemorial: true,
      space: { select: { name: true } },
      verifiers: {
        where: { status: "ACTIVE" },
        select: { userId: true, status: true },
      },
      passingReport: {
        select: {
          status: true,
          reporterUserId: true,
          evidenceName: true,
          reportedAt: true,
          expiresAt: true,
          coolingEndsAt: true,
          votes: {
            select: { verifierUserId: true, decision: true },
          },
        },
      },
    },
  });
}

export async function syncMemorialStage(db, profileId) {
  const now = new Date();
  await db.$transaction(
    async (tx) => {
      const profile = await tx.memorialProfile.findUnique({
        where: { id: profileId },
        include: { passingReport: { include: { votes: true } } },
      });
      if (!profile || !profile.passingReport) return;
      const report = profile.passingReport;

      if (!profile.publishMemorial && ["VERIFYING", "COOLING", "PUBLISHED"].includes(report.status)) {
        await tx.memorialVerificationVote.deleteMany({
          where: { reportId: report.id },
        });
        await tx.memorialPassingReport.update({
          where: { id: report.id },
          data: {
            status: "ACTIVE",
            reporterUserId: null,
            evidenceName: null,
            evidenceStorageKey: null,
            reportedAt: null,
            expiresAt: null,
            coolingStartsAt: null,
            coolingEndsAt: null,
            disputedAt: null,
            disputeReason: null,
            revision: { increment: 1 },
          },
        });
        await tx.memorialProfile.update({
          where: { id: profile.id },
          data: { stage: "ACTIVE", publishedAt: null, revision: { increment: 1 } },
        });
        await tx.memorialAuditEvent.create({
          data: { profileId: profile.id, actionKey: "audit.publishConsentRevoked" },
        });
        return;
      }

      if (
        report.status === "COOLING" &&
        !report.disputedAt &&
        report.coolingEndsAt &&
        now >= report.coolingEndsAt
      ) {
        if (!profile.publishMemorial) {
          return;
        }
        const quorumCount = await countActiveMemorialAccepted(tx, profile, report);
        if (quorumCount < 2) {
          await tx.memorialPassingReport.update({
            where: { id: report.id },
            data: {
              status: "VERIFYING",
              coolingStartsAt: null,
              coolingEndsAt: null,
              revision: { increment: 1 },
            },
          });
          await tx.memorialProfile.update({
            where: { id: profile.id },
            data: { stage: "VERIFYING", publishedAt: null, revision: { increment: 1 } },
          });
          await tx.memorialAuditEvent.create({
            data: { profileId: profile.id, actionKey: "audit.quorumLost" },
          });
          return;
        }
        await tx.memorialPassingReport.update({
          where: { id: report.id },
          data: { status: "PUBLISHED", revision: { increment: 1 } },
        });
        await tx.memorialProfile.update({
          where: { id: profile.id },
          data: { stage: "PUBLISHED", publishedAt: now, revision: { increment: 1 } },
        });
        await tx.memorialAuditEvent.create({
          data: { profileId: profile.id, actionKey: "audit.memorialPublished" },
        });
        return;
      }

      if (report.status === "VERIFYING" && report.expiresAt && now >= report.expiresAt) {
        await tx.memorialVerificationVote.deleteMany({
          where: { reportId: report.id },
        });
        await tx.memorialPassingReport.update({
          where: { id: report.id },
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
        await tx.memorialProfile.update({
          where: { id: profile.id },
          data: { stage: "ACTIVE", revision: { increment: 1 } },
        });
        await tx.memorialAuditEvent.create({
          data: { profileId: profile.id, actionKey: "audit.reportExpired" },
        });
      }
    },
    { isolationLevel: "Serializable" }
  );
}
