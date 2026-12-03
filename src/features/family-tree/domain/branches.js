// Branches use only confirmed parent edges. Other links do not imply ancestry.
export function visibleBranchIds(space, personId, direction) {
  const published = new Set(space.persons.filter((person) => !person.draft).map((person) => person.id));
  if (direction === "all" || !published.has(personId)) return published;
  const neighbors = new Map();
  for (const edge of space.relationships) {
    if (!["parent", "adoptiveParent"].includes(edge.type) || !published.has(edge.from) || !published.has(edge.to)) continue;
    const from = direction === "ancestors" ? edge.to : edge.from;
    const to = direction === "ancestors" ? edge.from : edge.to;
    if (!neighbors.has(from)) neighbors.set(from, []);
    neighbors.get(from).push(to);
  }
  const seen = new Set([personId]);
  const queue = [personId];
  for (let index = 0; index < queue.length; index++) {
    for (const next of neighbors.get(queue[index]) || []) {
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return seen;
}

export function visibleTreeIds(space, personId, direction, collapsedIds) {
  const visible = visibleBranchIds(space, personId, direction);
  for (const rootId of collapsedIds) {
    const descendants = visibleBranchIds(space, rootId, "descendants");
    for (const id of descendants) if (id !== rootId) visible.delete(id);
  }
  return visible;
}

export function hiddenDescendantCount(space, personId, collapsedIds) {
  if (!collapsedIds.has(personId)) return 0;
  return visibleBranchIds(space, personId, "descendants").size - 1;
}
