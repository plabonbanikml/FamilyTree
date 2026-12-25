export function buildCareTaskReadWhere(context, spaceIds, userId) {
  const managedSpaceIds = spaceIds.filter((spaceId) =>
    ["OWNER", "ADMIN"].includes(context.membershipBySpace.get(spaceId)?.role)
  );
  const recipientIds = [...context.recipientIds];
  const grantScopes = context.acceptedGrants
    .filter((grant) => Array.isArray(grant.categoriesJson) && grant.categoriesJson.length)
    .map((grant) => grant.recipientPersonId
      ? { spaceId: grant.spaceId, recipientPersonId: grant.recipientPersonId,
          category: { in: grant.categoriesJson } }
      : { spaceId: grant.spaceId, recipientPersonId: null,
          recipientName: grant.recipientName, category: { in: grant.categoriesJson } }
    );
  const access = [
    { assignedToUserId: userId },
    ...(managedSpaceIds.length ? [{ spaceId: { in: managedSpaceIds } }] : []),
    ...(recipientIds.length ? [{ recipientPersonId: { in: recipientIds } }] : []),
    ...grantScopes,
  ];
  return {
    spaceId: { in: spaceIds },
    cancelled: false,
    OR: access,
  };
}

export function buildCarePrescriptionReadWhere(context, spaceIds, userId) {
  const managedSpaceIds = spaceIds.filter((spaceId) =>
    ["OWNER", "ADMIN"].includes(context.membershipBySpace.get(spaceId)?.role)
  );
  const recipientIds = [...context.recipientIds];
  const grantScopes = context.acceptedGrants
    .filter((grant) => Array.isArray(grant.categoriesJson) && grant.categoriesJson.includes("medical"))
    .map((grant) => grant.recipientPersonId
      ? { spaceId: grant.spaceId, recipientPersonId: grant.recipientPersonId }
      : { spaceId: grant.spaceId, recipientPersonId: null, recipientName: grant.recipientName }
    );
  return {
    spaceId: { in: spaceIds },
    OR: [
      { sharedWithJson: { array_contains: userId } },
      ...(managedSpaceIds.length ? [{ spaceId: { in: managedSpaceIds } }] : []),
      ...(recipientIds.length ? [{ recipientPersonId: { in: recipientIds } }] : []),
      ...grantScopes,
    ],
  };
}
