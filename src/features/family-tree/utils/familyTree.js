export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 2;

export function clampZoom(value) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

export function fitTransform(width, height, canvasWidth = 900, canvasHeight = 650) {
  const scale = clampZoom(Math.min((width - 24) / canvasWidth, (height - 24) / canvasHeight, 1));
  return { scale, x: (width - canvasWidth * scale) / 2, y: (height - canvasHeight * scale) / 2 };
}

export function normalizeUid(value) {
  return value.trim().toUpperCase();
}

export function createInvitation({ uid, relationship, directory, existing, selfUid }) {
  const normalized = normalizeUid(uid);
  if (!normalized) return { ok: false, reason: "uidRequired" };
  if (!/^FT-[A-Z0-9-]{3,24}$/.test(normalized)) return { ok: false, reason: "invalidUid" };
  if (!relationship) return { ok: false, reason: "relationshipRequired" };
  if (normalized === selfUid) return { ok: false, reason: "selfInvite" };
  const recipient = directory.find((person) => person.uid === normalized);
  if (!recipient) return { ok: false, reason: "notFound" };
  if (existing.some((item) => item.uid === normalized && item.status !== "declined")) {
    return { ok: false, reason: "duplicate" };
  }
  return {
    ok: true,
    invitation: {
      id: `invite-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      uid: normalized,
      memberId: recipient.id,
      name: recipient.name,
      initials: recipient.initials,
      relationship,
      status: "pending",
    },
  };
}

export function updateInvitationStatus(invitations, id, nextStatus) {
  if (!["accepted", "declined"].includes(nextStatus)) return invitations;
  return invitations.map((item) => item.id === id && item.status === "pending"
    ? { ...item, status: nextStatus }
    : item);
}

export function acceptInvitation(members, invitation) {
  if (members.some((member) => member.uid === invitation.uid)) return members;
  const relative = members.find((member) => member.id === "sami") || members[0];
  if (!relative) return members;

  const generationOffset = getGenerationOffset(invitation.relationship);
  const member = {
    id: `member-${invitation.id}`,
    uid: invitation.uid,
    name: invitation.name,
    initials: invitation.initials || invitation.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase(),
    roleKey: "relative",
    relationship: invitation.relationship,
    generation: relative.generation + generationOffset,
    parentIds: invitation.relationship === "child" ? [relative.id]
      : invitation.relationship === "sibling" ? [...relative.parentIds]
        : [],
    spouseIds: invitation.relationship === "spouse" ? [relative.id] : [],
    relationLinks: invitation.relationship === "child" || invitation.relationship === "spouse"
      ? []
      : [{ memberId: relative.id, type: invitation.relationship }],
  };

  if (invitation.relationship === "spouse") {
    return [...members.map((item) => item.id === relative.id
      ? { ...item, spouseIds: [...new Set([...item.spouseIds, member.id])] }
      : item), member];
  }
  return [...members, member];
}

export function updateMemberDetails(members, id, changes) {
  const name = changes.name.trim();
  if (!name) return members;
  const initials = name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  const updated = members.map((member) => member.id === id
    ? { ...member, name, initials, ...(changes.roleKey ? { roleKey: changes.roleKey } : {}) }
    : member);
  const selected = updated.find((member) => member.id === id);
  if (!selected?.relationship || !changes.relationship || selected.relationship === changes.relationship) return updated;

  const relative = updated.find((member) => member.id === "sami") || updated.find((member) => member.id !== id);
  if (!relative) return updated;
  const relationship = changes.relationship;
  const generation = relative.generation + getGenerationOffset(relationship);
  const reconnected = updated.map((member) => {
    const clean = {
      ...member,
      parentIds: (member.parentIds || []).filter((memberId) => memberId !== id),
      spouseIds: (member.spouseIds || []).filter((memberId) => memberId !== id),
      relationLinks: (member.relationLinks || []).filter((link) => link.memberId !== id),
    };
    if (member.id !== id) return clean;
    return {
      ...clean,
      relationship,
      generation,
      parentIds: relationship === "child" ? [relative.id]
        : relationship === "sibling" ? [...relative.parentIds]
          : [],
      spouseIds: relationship === "spouse" ? [relative.id] : [],
      relationLinks: relationship === "child" || relationship === "spouse"
        ? []
        : [{ memberId: relative.id, type: relationship }],
    };
  });
  return relationship === "spouse"
    ? reconnected.map((member) => member.id === relative.id
      ? { ...member, spouseIds: [...new Set([...member.spouseIds, id])] }
      : member)
    : reconnected;
}

function getGenerationOffset(relationship) {
  return {
    parent: -1,
    child: 1,
    sibling: 0,
    spouse: 0,
    grandparent: -2,
    auntUncle: -1,
    cousin: 0,
    other: 0,
  }[relationship] ?? 0;
}

export function getTreeLayout(members) {
  const rows = new Map();
  for (const member of members) {
    const row = rows.get(member.generation) || [];
    row.push(member);
    rows.set(member.generation, row);
  }

  const generations = [...rows.keys()].sort((a, b) => a - b);
  const maxRowLength = Math.max(1, ...[...rows.values()].map((row) => row.length));
  const width = Math.max(900, maxRowLength * 190 + 100);
  const height = Math.max(500, generations.length * 190 + 100);
  const positions = new Map();
  generations.forEach((generation, rowIndex) => {
    const row = rows.get(generation).slice().sort((a, b) => a.name.localeCompare(b.name));
    const gap = width / (row.length + 1);
    row.forEach((member, index) => positions.set(member.id, {
      x: gap * (index + 1),
      y: 80 + rowIndex * 190,
    }));
  });
  return { width, height, positions };
}

export function getTreeConnections(members, positions) {
  const memberById = new Map(members.map((member) => [member.id, member]));
  const connections = new Map();
  const add = (fromId, toId, type) => {
    const from = positions.get(fromId);
    const to = positions.get(toId);
    if (!from || !to || fromId === toId) return;
    const key = [fromId, toId].sort().join(":");
    if (!connections.has(key)) connections.set(key, { from, to, type, key });
  };

  for (const member of members) {
    for (const parentId of member.parentIds || []) add(parentId, member.id, "parent");
    for (const spouseId of member.spouseIds || []) add(member.id, spouseId, "spouse");
    for (const link of member.relationLinks || []) {
      if (memberById.has(link.memberId)) add(member.id, link.memberId, link.type);
    }
  }
  return [...connections.values()];
}
