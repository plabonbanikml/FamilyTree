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
  if (!collapsedIds.size) return visible;
  const published = new Set(space.persons.filter((person) => !person.draft).map((person) => person.id));
  const children = new Map();
  for (const edge of space.relationships) {
    if (!["parent", "adoptiveParent"].includes(edge.type) || !published.has(edge.from) || !published.has(edge.to)) continue;
    if (!children.has(edge.from)) children.set(edge.from, []);
    children.get(edge.from).push(edge.to);
  }
  const hidden = new Set();
  for (const rootId of collapsedIds) {
    if (!published.has(rootId) || !visible.has(rootId)) continue;
    const descendants = new Set([rootId]);
    const queue = [rootId];
    for (let index = 0; index < queue.length; index++) {
      for (const childId of children.get(queue[index]) || []) {
        if (!descendants.has(childId)) { descendants.add(childId); queue.push(childId); }
      }
    }
    for (const id of descendants) if (id !== rootId && visible.delete(id)) hidden.add(id);
  }
  if (!hidden.size) return visible;

  const links = new Map();
  const partners = new Map();
  const addLink = (map, from, to) => {
    if (!map.has(from)) map.set(from, new Set());
    map.get(from).add(to);
  };
  for (const edge of space.relationships) {
    if (!published.has(edge.from) || !published.has(edge.to) || edge.from === edge.to) continue;
    addLink(links, edge.from, edge.to);
    addLink(links, edge.to, edge.from);
    if (edge.type === "partner") {
      addLink(partners, edge.from, edge.to);
      addLink(partners, edge.to, edge.from);
    }
  }

  const candidates = new Set();
  for (const id of hidden) for (const partnerId of partners.get(id) || []) {
    if (visible.has(partnerId)) candidates.add(partnerId);
  }
  let removed;
  do {
    removed = false;
    for (const id of candidates) {
      if (!visible.has(id) || collapsedIds.has(id)) continue;
      if ([...(links.get(id) || [])].some((neighborId) => visible.has(neighborId))) continue;
      visible.delete(id);
      removed = true;
      for (const partnerId of partners.get(id) || []) {
        if (visible.has(partnerId)) candidates.add(partnerId);
      }
    }
  } while (removed);
  return visible;
}

export function hiddenDescendantCount(space, personId, collapsedIds) {
  if (!collapsedIds.has(personId) || !space.persons.some((person) => person.id === personId && !person.draft)) return 0;
  return visibleBranchIds(space, personId, "descendants").size - 1;
}
