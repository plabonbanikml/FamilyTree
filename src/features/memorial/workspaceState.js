const PROFILE_FIELDS = ["displayName", "epitaph", "portrait"];
const PROFILE_CONSENT_FIELDS = [
  "publishMemorial",
  "autoPostToFamily",
  "allowAiCompanion",
  "farewellHeadline",
  "audience",
  "coolingDays",
  "inviteToken",
];

export function getMemorialWorkspaceChanges(current, next) {
  const profileChanged =
    PROFILE_FIELDS.some((field) => next[field] !== current[field]) ||
    PROFILE_CONSENT_FIELDS.some(
      (field) => next.consent[field] !== current.consent[field]
    );
  const verifiersChanged =
    JSON.stringify(next.consent.verifierIds) !==
    JSON.stringify(current.consent.verifierIds);
  const dryRunProtocol =
    next.protocol !== current.protocol && !profileChanged && !verifiersChanged
      ? next.protocol
      : null;

  return {
    dryRunProtocol,
    verifierIds: verifiersChanged ? next.consent.verifierIds : null,
    profileUpdate: profileChanged
      ? {
          displayName: next.displayName,
          epitaph: next.epitaph,
          portraitUrl: next.portrait,
          publishMemorial: next.consent.publishMemorial,
          autoPostToFamily: next.consent.autoPostToFamily,
          allowAiCompanion: next.consent.allowAiCompanion,
          farewellHeadline: next.consent.farewellHeadline,
          audience: String(next.consent.audience || "family").toUpperCase(),
          coolingDays: next.consent.coolingDays,
          rotateInviteToken:
            Boolean(next.consent.inviteToken) &&
            next.consent.inviteToken !== current.consent.inviteToken,
        }
      : null,
  };
}
