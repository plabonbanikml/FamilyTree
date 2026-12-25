function membershipKey(spaceId, userId) {
  return JSON.stringify([spaceId, userId]);
}

export function getEligibleMemorialVerifierIds(
  profile,
  activeMemberships,
  excludedUserId = null
) {
  const memberships = new Set(
    activeMemberships
      .filter((membership) => membership.status === "ACTIVE")
      .map((membership) => membershipKey(membership.spaceId, membership.userId))
  );
  const eligibleIds = new Set();

  for (const verifier of profile.verifiers || []) {
    if (
      verifier.status === "ACTIVE" &&
      verifier.userId !== profile.ownerUserId &&
      verifier.userId !== excludedUserId &&
      memberships.has(membershipKey(profile.spaceId, verifier.userId))
    ) {
      eligibleIds.add(verifier.userId);
    }
  }

  return [...eligibleIds];
}

function toIsoString(value) {
  return value instanceof Date ? value.toISOString() : value || null;
}

export function buildMemorialProtocolInbox(
  profiles,
  userId,
  memberSpaceIds,
  activeMemberships
) {
  const memberSpaces = new Set(memberSpaceIds);
  const scopedProfiles = profiles.filter(
    (profile) =>
      profile.ownerUserId !== userId &&
      profile.publishMemorial === true &&
      memberSpaces.has(profile.spaceId)
  );

  const reportableProfiles = scopedProfiles
    .filter((profile) => profile.stage === "ACTIVE")
    .map((profile) => ({
      profileId: profile.id,
      displayName: profile.displayName,
      spaceName: profile.space?.name || "",
      eligibleVerifierCount: getEligibleMemorialVerifierIds(
        profile,
        activeMemberships,
        userId
      ).length,
    }));

  const activeReports = scopedProfiles.flatMap((profile) => {
    const report = profile.passingReport;
    if (
      !report ||
      !["VERIFYING", "COOLING"].includes(report.status) ||
      profile.stage !== report.status
    ) {
      return [];
    }

    const isReporter = report.reporterUserId === userId;
    const eligibleVerifierIds = getEligibleMemorialVerifierIds(
      profile,
      activeMemberships,
      report.reporterUserId
    );
    const canVote = eligibleVerifierIds.includes(userId);
    if (!isReporter && !canVote) return [];

    const acceptedVerifierIds = new Set(
      report.votes
        .filter(
          (vote) =>
            vote.decision === "ACCEPTED" &&
            eligibleVerifierIds.includes(vote.verifierUserId)
        )
        .map((vote) => vote.verifierUserId)
    );
    const myVote = report.votes.find(
      (vote) => vote.verifierUserId === userId
    );

    return [
      {
        profileId: profile.id,
        displayName: profile.displayName,
        spaceName: profile.space?.name || "",
        status: report.status,
        evidenceName: report.evidenceName || null,
        reportedAt: toIsoString(report.reportedAt),
        expiresAt: toIsoString(report.expiresAt),
        coolingEndsAt: toIsoString(report.coolingEndsAt),
        quorumCount: acceptedVerifierIds.size,
        myVote: myVote?.decision || null,
        canVote: canVote && !isReporter,
        isReporter,
      },
    ];
  });

  return { reportableProfiles, activeReports };
}
