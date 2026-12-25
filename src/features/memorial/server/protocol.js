import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import {
  buildMemorialProtocolInbox,
  getEligibleMemorialVerifierIds,
} from "@/features/memorial/protocolInbox";

const REPORT_EXPIRY_DAYS = 30;

async function isActiveSpaceMember(tx, spaceId, userId) {
  const m = await tx.membership.findUnique({
    where: { spaceId_userId: { spaceId, userId } },
    select: { status: true },
  });
  return m?.status === "ACTIVE";
}

async function countActiveMemorialAccepted(tx, profile, report) {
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

async function loadMemorialProtocolProfiles(db, userId, spaceIds) {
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

export async function listMemorialProtocolInbox(userId) {
  const db = getPrisma();
  const memberships = await db.membership.findMany({
    where: { userId, status: "ACTIVE" },
    select: { spaceId: true },
  });
  const memberSpaceIds = [...new Set(memberships.map(({ spaceId }) => spaceId))];
  if (!memberSpaceIds.length) {
    return { reportableProfiles: [], activeReports: [] };
  }

  let profiles = await loadMemorialProtocolProfiles(db, userId, memberSpaceIds);
  const now = Date.now();
  const dueProfiles = profiles.filter((profile) => {
    const report = profile.passingReport;
    return (
      (report?.status === "VERIFYING" &&
        report.expiresAt &&
        now >= report.expiresAt.getTime()) ||
      (report?.status === "COOLING" &&
        report.coolingEndsAt &&
        now >= report.coolingEndsAt.getTime())
    );
  });
  if (dueProfiles.length) {
    await Promise.all(
      dueProfiles.map((profile) => syncMemorialStage(db, profile.id))
    );
    profiles = await loadMemorialProtocolProfiles(db, userId, memberSpaceIds);
  }

  const activeMemberships = await db.membership.findMany({
    where: { spaceId: { in: memberSpaceIds }, status: "ACTIVE" },
    select: { spaceId: true, userId: true, status: true },
  });

  return buildMemorialProtocolInbox(
    profiles,
    userId,
    memberSpaceIds,
    activeMemberships
  );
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

export async function submitMemorialPassingReport(
  reporterUserId,
  { profileId, evidenceName = null }
) {
  const db = getPrisma();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + REPORT_EXPIRY_DAYS * 86400000);

  return db.$transaction(
    async (tx) => {
      const profile = await tx.memorialProfile.findUnique({
        where: { id: profileId },
        include: { passingReport: true, verifiers: true },
      });
      if (!profile) throw new HttpError("notFound", 404);
      if (profile.ownerUserId === reporterUserId) {
        throw new HttpError("ownerCannotReportSelf", 403);
      }
      if (!(await isActiveSpaceMember(tx, profile.spaceId, reporterUserId))) {
        throw new HttpError("forbidden", 403);
      }
      if (!profile.publishMemorial) {
        throw new HttpError("publishConsentRequired", 403);
      }
      if (profile.stage !== "ACTIVE") {
        throw new HttpError("reportAlreadyActive", 409);
      }
      const assignedVerifierIds = profile.verifiers
        .filter(
          (verifier) =>
            verifier.status === "ACTIVE" &&
            verifier.userId !== profile.ownerUserId &&
            verifier.userId !== reporterUserId
        )
        .map((verifier) => verifier.userId);
      const activeVerifierMemberships = assignedVerifierIds.length
        ? await tx.membership.findMany({
            where: {
              spaceId: profile.spaceId,
              status: "ACTIVE",
              userId: { in: assignedVerifierIds },
            },
            select: { spaceId: true, userId: true, status: true },
          })
        : [];
      if (
        getEligibleMemorialVerifierIds(
          profile,
          activeVerifierMemberships,
          reporterUserId
        ).length < 2
      ) {
        throw new HttpError("insufficientVerifiers", 409);
      }

      const report = await tx.memorialPassingReport.upsert({
        where: { profileId: profile.id },
        create: {
          profileId: profile.id,
          reporterUserId,
          evidenceName: evidenceName ? String(evidenceName).slice(0, 200) : null,
          status: "VERIFYING",
          reportedAt: now,
          expiresAt,
        },
        update: {
          reporterUserId,
          evidenceName: evidenceName ? String(evidenceName).slice(0, 200) : null,
          status: "VERIFYING",
          reportedAt: now,
          expiresAt,
          coolingStartsAt: null,
          coolingEndsAt: null,
          disputedAt: null,
          disputeReason: null,
          revision: { increment: 1 },
        },
      });
      await tx.memorialVerificationVote.deleteMany({ where: { reportId: report.id } });
      await tx.memorialProfile.update({
        where: { id: profile.id },
        data: { stage: "VERIFYING", revision: { increment: 1 } },
      });
      await tx.memorialAuditEvent.create({
        data: {
          profileId: profile.id,
          actorUserId: reporterUserId,
          actionKey: "audit.reportSubmitted",
        },
      });
      return { reportId: report.id, status: "VERIFYING", expiresAt };
    },
    { isolationLevel: "Serializable" }
  );
}

export async function voteOnMemorialReport(
  verifierUserId,
  { profileId, decision, note = null }
) {
  if (!["ACCEPTED", "REJECTED", "WITHDRAW"].includes(decision)) {
    throw new HttpError("invalidInput", 400);
  }
  const db = getPrisma();
  const now = new Date();

  return db.$transaction(
    async (tx) => {
      const profile = await tx.memorialProfile.findUnique({
        where: { id: profileId },
        include: { verifiers: true, passingReport: { include: { votes: true } } },
      });
      if (!profile || !profile.passingReport) throw new HttpError("notFound", 404);
      const report = profile.passingReport;
      if (report.status !== "VERIFYING" && report.status !== "COOLING") {
        throw new HttpError("invalidTransition", 409);
      }
      if (!(await isActiveSpaceMember(tx, profile.spaceId, verifierUserId))) {
        throw new HttpError("forbidden", 403);
      }
      if (!profile.verifiers.some((v) => v.userId === verifierUserId && v.status === "ACTIVE")) {
        throw new HttpError("forbidden", 403);
      }
      if (!profile.publishMemorial) {
        throw new HttpError("publishConsentRequired", 403);
      }
      if (report.reporterUserId === verifierUserId) {
        throw new HttpError("reporterCannotVerify", 403);
      }

      if (decision === "WITHDRAW") {
        await tx.memorialVerificationVote.deleteMany({
          where: { reportId: report.id, verifierUserId },
        });
      } else {
        await tx.memorialVerificationVote.upsert({
          where: { reportId_verifierUserId: { reportId: report.id, verifierUserId } },
          create: {
            reportId: report.id,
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

      const refreshed = await tx.memorialPassingReport.findUnique({
        where: { id: report.id },
        include: { votes: true },
      });
      const quorumCount = await countActiveMemorialAccepted(tx, profile, refreshed);
      let nextStatus = report.status;
      let coolingStartsAt = report.coolingStartsAt;
      let coolingEndsAt = report.coolingEndsAt;
      if (quorumCount >= 2 && report.status === "VERIFYING") {
        nextStatus = "COOLING";
        coolingStartsAt = now;
        coolingEndsAt = new Date(
          now.getTime() + (profile.coolingDays || 7) * 86400000
        );
      } else if (quorumCount < 2 && report.status === "COOLING") {
        nextStatus = "VERIFYING";
        coolingStartsAt = null;
        coolingEndsAt = null;
      }

      await tx.memorialPassingReport.update({
        where: { id: report.id },
        data: {
          status: nextStatus,
          coolingStartsAt,
          coolingEndsAt,
          revision: { increment: 1 },
        },
      });
      await tx.memorialProfile.update({
        where: { id: profile.id },
        data: { stage: nextStatus, revision: { increment: 1 } },
      });
      await tx.memorialAuditEvent.create({
        data: {
          profileId: profile.id,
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

export async function disputeMemorialReport(
  ownerUserId,
  { action = "freeze", reason = "" }
) {
  const db = getPrisma();
  const now = new Date();
  return db.$transaction(
    async (tx) => {
      const profile = await tx.memorialProfile.findUnique({
        where: { ownerUserId },
        include: { passingReport: true },
      });
      if (!profile) throw new HttpError("notFound", 404);

      if (action === "clear") {
        if (profile.passingReport) {
          await tx.memorialVerificationVote.deleteMany({
            where: { reportId: profile.passingReport.id },
          });
          await tx.memorialPassingReport.update({
            where: { id: profile.passingReport.id },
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
        }
        await tx.memorialProfile.update({
          where: { id: profile.id },
          data: { stage: "ACTIVE", publishedAt: null, revision: { increment: 1 } },
        });
        await tx.memorialAuditEvent.create({
          data: {
            profileId: profile.id,
            actorUserId: ownerUserId,
            actionKey: "audit.protocolReset",
          },
        });
        return { stage: "ACTIVE" };
      }

      await tx.memorialPassingReport.upsert({
        where: { profileId: profile.id },
        create: {
          profileId: profile.id,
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
          revision: { increment: 1 },
        },
      });
      await tx.memorialProfile.update({
        where: { id: profile.id },
        data: { stage: "FROZEN", publishedAt: null, revision: { increment: 1 } },
      });
      await tx.memorialAuditEvent.create({
        data: {
          profileId: profile.id,
          actorUserId: ownerUserId,
          actionKey: "audit.ownerAliveFreeze",
        },
      });
      return { stage: "FROZEN" };
    },
    { isolationLevel: "Serializable" }
  );
}
