// Pure rules for a space-local relationship graph. Membership is owned by Family Management.
export const RELATION_TYPES = ["parent", "partner", "guardian", "reportedSibling", "reportedRelative"];

export function validateRelationship(space, edge, replacingId = null) {
  if (!RELATION_TYPES.includes(edge.type)) return "invalidRelationship";
  if (edge.from === edge.to) return "selfRelationship";
  if (![edge.from, edge.to].every((id) => space.persons.some((person) => person.id === id && !person.draft))) return "missingPerson";
  const remaining = space.relationships.filter((item) => item.id !== replacingId);
  if (remaining.some((item) => item.type === edge.type && ((item.from === edge.from && item.to === edge.to) || (["partner", "reportedSibling", "reportedRelative"].includes(edge.type) && item.from === edge.to && item.to === edge.from)))) return "duplicateRelationship";
  if (edge.type === "parent") {
    const visit = [edge.to];
    const seen = new Set();
    while (visit.length) {
      const current = visit.pop();
      if (current === edge.from) return "ancestryCycle";
      if (seen.has(current)) continue;
      seen.add(current);
      for (const link of remaining) if (link.type === "parent" && link.from === current) visit.push(link.to);
    }
  }
  return null;
}

export function proposeRelationship(space, proposal) {
  if (proposal.operation === "remove" && !proposal.replacesId) throw new Error("invalidRelationship");
  if (proposal.replacesId && !space.relationships.some((edge) => edge.id === proposal.replacesId)) throw new Error("conflict");
  const error = proposal.operation === "remove" ? null : validateRelationship(space, proposal.edge, proposal.replacesId);
  if (error) throw new Error(error);
  return { ...space, proposals: [...space.proposals, { ...proposal, previousEdge: space.relationships.find((edge) => edge.id === proposal.replacesId) || null, status: "pending", baseRevision: space.graphRevision }] };
}

export function reviewRelationship(space, proposalId, decision) {
  const proposal = space.proposals.find((item) => item.id === proposalId);
  if (!proposal || proposal.status !== "pending") throw new Error("invalidTransition");
  if (!["confirmed", "declined"].includes(decision)) throw new Error("invalidTransition");
  if (decision === "confirmed") {
    if (proposal.baseRevision !== space.graphRevision) throw new Error("conflict");
    const error = proposal.operation === "remove" ? null : validateRelationship(space, proposal.edge, proposal.replacesId);
    if (error) throw new Error(error);
  }
  return {
    ...space,
    graphRevision: space.graphRevision + (decision === "confirmed" ? 1 : 0),
    relationships: decision === "confirmed"
      ? [...space.relationships.filter((edge) => edge.id !== proposal.replacesId), ...(proposal.operation === "remove" ? [] : [{ ...proposal.edge, id: proposal.replacesId || proposal.id }])]
      : space.relationships,
    proposals: space.proposals.map((item) => item.id === proposalId ? { ...item, status: decision } : item),
  };
}

export function projectMembers(space) {
  const visible = space.persons.filter((person) => !person.draft);
  const generations = new Map(visible.map((person) => [person.id, 0]));
  const parentIds = new Map(visible.map((person) => [person.id, []]));
  const spouseIds = new Map(visible.map((person) => [person.id, []]));
  const relationLinks = new Map(visible.map((person) => [person.id, []]));
  const parentEdges = [];
  for (const edge of space.relationships) {
    if (!generations.has(edge.from) || !generations.has(edge.to)) continue;
    if (edge.type === "parent") { parentIds.get(edge.to).push(edge.from); parentEdges.push(edge); }
    else if (edge.type === "partner") { spouseIds.get(edge.from).push(edge.to); spouseIds.get(edge.to).push(edge.from); }
    else relationLinks.get(edge.from).push({ memberId: edge.to, type: edge.type });
  }
  // A bounded longest-path pass over parent edges; partner/guardian links imply no ancestry.
  for (let pass = 0; pass < visible.length; pass++) {
    let changed = false;
    for (const edge of parentEdges) {
      const next = Math.max(generations.get(edge.to), generations.get(edge.from) + 1);
      if (next !== generations.get(edge.to)) { generations.set(edge.to, next); changed = true; }
    }
    if (!changed) break;
  }
  // In the canvas, align a partner with known parents to the same row when the
  // other partner has no recorded parents. This does not create an ancestry link.
  const hasParent = new Set(parentEdges.map((edge) => edge.to));
  for (const edge of space.relationships) {
    if (edge.type !== "partner" || !generations.has(edge.from) || !generations.has(edge.to)) continue;
    if (hasParent.has(edge.from) && !hasParent.has(edge.to)) generations.set(edge.to, generations.get(edge.from));
    if (hasParent.has(edge.to) && !hasParent.has(edge.from)) generations.set(edge.from, generations.get(edge.to));
  }
  return visible.map((person) => ({
    ...person,
    initials: person.name.trim().split(/\s+/).map((part) => Array.from(part)[0]).slice(0, 2).join(""),
    roleKey: "relative",
    generation: generations.get(person.id),
    parentIds: parentIds.get(person.id),
    spouseIds: spouseIds.get(person.id),
    relationLinks: relationLinks.get(person.id),
  }));
}

export function addDraftPerson(space, person) {
  if (!person.name.trim()) throw new Error("nameRequired");
  if (person.uid && space.persons.some((item) => item.uid === person.uid)) throw new Error("duplicatePerson");
  return { ...space, persons: [...space.persons, { ...person, name: person.name.trim(), draft: true }] };
}

export function editPerson(space, id, name, revision) {
  const person = space.persons.find((item) => item.id === id);
  if (!person || person.revision !== revision) throw new Error("conflict");
  if (!name.trim()) throw new Error("nameRequired");
  // Only the requested record changes: its existing relationships remain intact.
  return { ...space, persons: space.persons.map((item) => item.id === id ? { ...item, name: name.trim(), lang: /[\u0980-\u09ff]/.test(name) ? "bn" : "en", revision: item.revision + 1 } : item) };
}
