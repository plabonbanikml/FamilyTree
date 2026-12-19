// Pure rules for a space-local relationship graph. Membership is owned by Family Management.
export const RELATION_TYPES = ["parent", "adoptiveParent", "stepParent", "partner", "guardian", "reportedSibling", "reportedRelative"];
const ANCESTRY_TYPES = new Set(["parent", "adoptiveParent"]);

export function validateRelationship(space, edge, replacingId = null) {
  if (!RELATION_TYPES.includes(edge.type)) return "invalidRelationship";
  if (edge.from === edge.to) return "selfRelationship";
  if (![edge.from, edge.to].every((id) => space.persons.some((person) => person.id === id && !person.draft))) return "missingPerson";
  const remaining = space.relationships.filter((item) => item.id !== replacingId);
  if (remaining.some((item) => item.type === edge.type && ((item.from === edge.from && item.to === edge.to) || (["partner", "reportedSibling", "reportedRelative"].includes(edge.type) && item.from === edge.to && item.to === edge.from)))) return "duplicateRelationship";
  if (ANCESTRY_TYPES.has(edge.type) && remaining.some((item) => ANCESTRY_TYPES.has(item.type) && item.from === edge.from && item.to === edge.to)) return "duplicateRelationship";
  if (remaining.some((item) => item.from === edge.from && item.to === edge.to &&
    ((edge.type === "stepParent" && ANCESTRY_TYPES.has(item.type)) || (ANCESTRY_TYPES.has(edge.type) && item.type === "stepParent")))) return "duplicateRelationship";
  if (ANCESTRY_TYPES.has(edge.type)) {
    const visit = [edge.to];
    const seen = new Set();
    while (visit.length) {
      const current = visit.pop();
      if (current === edge.from) return "ancestryCycle";
      if (seen.has(current)) continue;
      seen.add(current);
      for (const link of remaining) if (ANCESTRY_TYPES.has(link.type) && link.from === current) visit.push(link.to);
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
  const parentLinkTypes = new Map(visible.map((person) => [person.id, {}]));
  const spouseIds = new Map(visible.map((person) => [person.id, []]));
  const relationLinks = new Map(visible.map((person) => [person.id, []]));
  const parentEdges = [];
  for (const edge of space.relationships) {
    if (!generations.has(edge.from) || !generations.has(edge.to)) continue;
    if (ANCESTRY_TYPES.has(edge.type)) { parentIds.get(edge.to).push(edge.from); parentLinkTypes.get(edge.to)[edge.from] = edge.type; parentEdges.push(edge); }
    else if (edge.type === "partner") { spouseIds.get(edge.from).push(edge.to); spouseIds.get(edge.to).push(edge.from); }
    else relationLinks.get(edge.from).push({ memberId: edge.to, type: edge.type });
  }
  for (const ids of spouseIds.values()) ids.sort();
  // Confirmed ancestry is acyclic. Walk it once so a deep tree does not need
  // one full edge scan per generation.
  const indegree = new Map(visible.map((person) => [person.id, 0]));
  const children = new Map(visible.map((person) => [person.id, []]));
  for (const edge of parentEdges) {
    indegree.set(edge.to, indegree.get(edge.to) + 1);
    children.get(edge.from).push(edge.to);
  }
  const queue = visible.filter((person) => indegree.get(person.id) === 0).map((person) => person.id);
  for (let index = 0; index < queue.length; index++) {
    const parentId = queue[index];
    for (const childId of children.get(parentId)) {
      generations.set(childId, Math.max(generations.get(childId), generations.get(parentId) + 1));
      indegree.set(childId, indegree.get(childId) - 1);
      if (indegree.get(childId) === 0) queue.push(childId);
    }
  }
  // Anchor a parentless partner to a known partner's generation. If there are
  // several possible rows, the lower median is stable regardless of edge order.
  // Ancestry still determines the minimum row for every descendant.
  const hasParent = new Set(parentEdges.map((edge) => edge.to));
  const partnerAnchors = new Map();
  for (const edge of space.relationships) {
    if (edge.type !== "partner" || !generations.has(edge.from) || !generations.has(edge.to)) continue;
    const fromHasParent = hasParent.has(edge.from);
    const toHasParent = hasParent.has(edge.to);
    if (fromHasParent === toHasParent) continue;
    const personId = fromHasParent ? edge.to : edge.from;
    const partnerId = fromHasParent ? edge.from : edge.to;
    const anchors = partnerAnchors.get(personId) || new Map();
    anchors.set(partnerId, generations.get(partnerId));
    partnerAnchors.set(personId, anchors);
  }
  for (const [personId, anchors] of partnerAnchors) {
    const sorted = [...anchors.values()].sort((a, b) => a - b);
    generations.set(personId, sorted[Math.floor((sorted.length - 1) / 2)]);
  }
  // Partner alignment can raise the starting generation of an ancestor. Walk
  // the ancestry order again so none of their children remain on that row.
  for (const parentId of queue) {
    for (const childId of children.get(parentId)) {
      generations.set(childId, Math.max(generations.get(childId), generations.get(parentId) + 1));
    }
  }
  return visible.map((person) => ({
    ...person,
    initials: person.name.trim().split(/\s+/).map((part) => Array.from(part)[0]).slice(0, 2).join(""),
    roleKey: "relative",
    generation: generations.get(person.id),
    parentIds: parentIds.get(person.id),
    parentLinkTypes: parentLinkTypes.get(person.id),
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
