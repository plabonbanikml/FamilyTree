// Development simulation only. These checks are not server authorization.
export function activeSpaces(state, accountId) {
  return state.spaces.filter((space) => space.memberships.some((member) => member.accountId === accountId && member.status === "active"));
}

export function requestMembership(state, code, accountId, now) {
  const normalized = code.replace(/[\u09e6-\u09ef]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6)).replace(/[\s-]/g, "");
  const space = state.spaces.find((item) => item.invites.some((invite) => invite.code === normalized && invite.status === "open" && invite.targetAccountId === accountId && Date.parse(invite.expiresAt) > now));
  if (!/^\d{16}$/.test(normalized) || !space) throw new Error("invalidCode");
  const membership = space.memberships.find((item) => item.accountId === accountId);
  if (membership && ["pending", "approved", "active"].includes(membership.status)) throw new Error("duplicateRequest");
  return { ...state, spaces: state.spaces.map((item) => item.id !== space.id ? item : {
    ...item,
    invites: item.invites.map((invite) => invite.code === normalized ? { ...invite, status: "used", usedBy: accountId } : invite),
    memberships: [...item.memberships.filter((member) => member.accountId !== accountId), { accountId, status: "pending", role: "member" }],
  }) };
}

export function changeMembership(state, spaceId, accountId, nextStatus, viewerAccountId = accountId) {
  const space = state.spaces.find((item) => item.id === spaceId);
  const member = space?.memberships.find((item) => item.accountId === accountId);
  const transitions = { pending: ["approved", "declined"], approved: ["active", "declined"], active: ["left", "revoked"] };
  if (!transitions[member?.status]?.includes(nextStatus) || (accountId === space.ownerId && nextStatus !== "active")) throw new Error("invalidTransition");
  return { ...state, activeSpaceId: nextStatus === "active" && accountId === viewerAccountId ? spaceId : ["left", "revoked"].includes(nextStatus) && accountId === viewerAccountId && state.activeSpaceId === spaceId ? null : state.activeSpaceId, spaces: state.spaces.map((item) => item.id !== spaceId ? item : {
    ...item, memberships: item.memberships.map((entry) => entry.accountId === accountId ? { ...entry, status: nextStatus } : entry),
  }) };
}

export function createSpace(state, { id, name, lang, accountId, person }) {
  if (!name.trim() || name.trim().length > 80) throw new Error("nameRequired");
  return { ...state, onboarding: "done", activeSpaceId: id, spaces: [...state.spaces, {
    id, name: name.trim(), lang, ownerId: accountId, memberships: [{ accountId, role: "owner", status: "active" }],
    persons: [{ ...person }], relationships: [], graphRevision: 0, proposals: [], audit: [], claims: [], invites: [],
  }] };
}

export function requestClaim(space, claim) {
  if (!space.memberships.some((member) => member.accountId === claim.accountId && member.status === "active")) throw new Error("noAccess");
  const person = space.persons.find((item) => item.id === claim.personId && !item.draft);
  if (!person || person.accountId || space.persons.some((item) => item.accountId === claim.accountId) || space.claims.some((item) => item.status === "pending" && (item.personId === claim.personId || item.accountId === claim.accountId))) throw new Error("duplicateClaim");
  return { ...space, claims: [...space.claims, { ...claim, status: "pending" }] };
}

export function reviewClaim(space, id, decision) {
  const claim = space.claims.find((item) => item.id === id && item.status === "pending");
  if (!claim || !["confirmed", "declined"].includes(decision)) throw new Error("invalidTransition");
  if (decision === "confirmed") {
    const remaining = { ...space, claims: space.claims.filter((item) => item.id !== id) };
    requestClaim(remaining, claim); // Recheck availability and membership at approval time.
  }
  return { ...space, claims: space.claims.map((item) => item.id === id ? { ...item, status: decision } : item), persons: space.persons.map((person) => decision === "confirmed" && person.id === claim.personId ? { ...person, accountId: claim.accountId, revision: person.revision + 1 } : person) };
}

export function migrateLegacy(legacy, state, accountId) {
  if (!Array.isArray(legacy?.members) || !legacy.members.length) return state;
  const members = legacy.members.filter((member) => typeof member.id === "string" && typeof member.name === "string");
  if (!members.length) return state;
  const ids = new Set(members.map((member) => member.id));
  const relationships = [];
  function add(from, to, type) {
    if (!ids.has(from) || !ids.has(to) || from === to) return;
    if (relationships.some((edge) => edge.type === type && ((edge.from === from && edge.to === to) || (type === "partner" && edge.from === to && edge.to === from)))) return;
    relationships.push({ id: `legacy-${relationships.length}`, from, to, type });
  }
  for (const member of members) {
    for (const parent of member.parentIds || []) add(parent, member.id, "parent");
    for (const spouse of member.spouseIds || []) add(member.id, spouse, "partner");
    for (const link of member.relationLinks || []) add(member.id, link.memberId, link.type === "parent" ? "parent" : "reportedRelative");
  }
  return { ...state, onboarding: "done", activeSpaceId: "legacy-demo", spaces: [...state.spaces, {
    id: "legacy-demo", name: "Imported demo", lang: "en", imported: true, ownerId: accountId,
    memberships: [{ accountId, status: "active", role: "owner" }],
    persons: members.map((member) => ({ id: member.id, uid: member.uid || "", name: member.name, lang: /[\u0980-\u09ff]/.test(member.name) ? "bn" : "en", draft: false, revision: 0 })),
    relationships, graphRevision: 0, proposals: [], invites: [], claims: [], audit: [],
    legacyInvitations: Array.isArray(legacy.invitations) ? legacy.invitations.filter((invite) => invite && typeof invite === "object").map((invite, index) => ({
      id: typeof invite.id === "string" ? invite.id : `legacy-invite-${index}`,
      uid: typeof invite.uid === "string" ? invite.uid : "",
      name: typeof invite.name === "string" ? invite.name : "",
      relationship: typeof invite.relationship === "string" ? invite.relationship : "other",
      status: ["pending", "accepted", "declined"].includes(invite.status) ? invite.status : "unknown",
    })) : [],
  }] };
}
