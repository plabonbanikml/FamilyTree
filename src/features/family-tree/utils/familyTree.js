export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 2;

export function clampZoom(value, minimum = MIN_ZOOM) {
  return Math.min(MAX_ZOOM, Math.max(minimum, value));
}

export function fitTransform(width, height, canvasWidth = 900, canvasHeight = 650) {
  const scale = Math.max(0.0001, Math.min((width - 24) / canvasWidth, (height - 24) / canvasHeight, 1));
  return { scale, x: (width - canvasWidth * scale) / 2, y: (height - canvasHeight * scale) / 2 };
}

export function getTreeLayout(members) {
  const rows = new Map();
  for (const member of members) {
    const row = rows.get(member.generation) || [];
    row.push(member);
    rows.set(member.generation, row);
  }
  const generations = [...rows.keys()].sort((a, b) => a - b);
  const children = new Map(members.map((member) => [member.id, []]));
  for (const member of members) for (const parentId of member.parentIds || []) children.get(parentId)?.push(member.id);
  for (const row of rows.values()) row.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

  // Repeated barycentric sweeps keep children close to their known parents.
  // Stable ties preserve a readable alphabetical order for unrelated people.
  function reorder(generation, neighborIds) {
    const row = rows.get(generation);
    if (!row || row.length < 2) return;
    const order = new Map(row.map((member, index) => [member.id, index]));
    const neighborOrder = new Map(neighborIds.map((id, index) => [id, index]));
    const score = (member) => {
      const neighbors = (member.parentIds || []).filter((id) => neighborOrder.has(id));
      return neighbors.length ? neighbors.reduce((total, id) => total + neighborOrder.get(id), 0) / neighbors.length : order.get(member.id);
    };
    row.sort((a, b) => score(a) - score(b) || order.get(a.id) - order.get(b.id));
  }
  for (let sweep = 0; sweep < 3; sweep++) {
    for (let index = 1; index < generations.length; index++) {
      const before = generations.slice(0, index).flatMap((generation) => rows.get(generation).map((member) => member.id));
      reorder(generations[index], before);
    }
    for (let index = generations.length - 2; index >= 0; index--) {
      const row = rows.get(generations[index]);
      const after = generations.slice(index + 1).flatMap((generation) => rows.get(generation).map((member) => member.id));
      const afterOrder = new Map(after.map((id, position) => [id, position]));
      const previous = new Map(row.map((member, position) => [member.id, position]));
      const score = (member) => {
        const known = (children.get(member.id) || []).filter((id) => afterOrder.has(id));
        return known.length ? known.reduce((total, id) => total + afterOrder.get(id), 0) / known.length : previous.get(member.id);
      };
      row.sort((a, b) => score(a) - score(b) || previous.get(a.id) - previous.get(b.id));
    }
  }
  const maxRowLength = Math.max(1, ...[...rows.values()].map((row) => row.length));
  const width = Math.max(900, maxRowLength * 190 + 100);
  const height = Math.max(500, generations.length * 190 + 100);
  const positions = new Map();
  generations.forEach((generation, rowIndex) => {
    const row = rows.get(generation);
    const gap = width / (row.length + 1);
    row.forEach((member, index) => positions.set(member.id, { x: gap * (index + 1), y: 80 + rowIndex * 190 }));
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
    const key = `${type}:${[fromId, toId].sort().join(":")}`;
    if (!connections.has(key)) connections.set(key, { from, to, fromId, toId, type, key });
  };
  for (const member of members) {
    for (const parentId of member.parentIds || []) add(parentId, member.id, "parent");
    for (const spouseId of member.spouseIds || []) add(member.id, spouseId, "partner");
    for (const link of member.relationLinks || []) {
      if (memberById.has(link.memberId)) add(member.id, link.memberId, link.type);
    }
  }
  return [...connections.values()];
}

// Route shared children through one junction so parent lines stay readable.
// A junction denotes shared children, never a partner relationship.
export function getTreeParentRoutes(members, positions, selectedId = null) {
  const groups = new Map();
  for (const child of members) {
    if (selectedId && child.id !== selectedId && !(child.parentIds || []).includes(selectedId)) continue;
    const parentIds = [...new Set(child.parentIds || [])].filter((id) => positions.has(id) && (!selectedId || child.id === selectedId || id === selectedId)).sort();
    if (!parentIds.length || !positions.has(child.id)) continue;
    const key = `${child.generation}:${parentIds.join(":")}`;
    const group = groups.get(key) || { key, parentIds, children: [] };
    group.children.push(child.id);
    groups.set(key, group);
  }
  const routes = [];
  for (const group of groups.values()) {
    const parents = group.parentIds.map((id) => ({ id, ...positions.get(id) }));
    const children = group.children.map((id) => ({ id, ...positions.get(id) }));
    const junctionX = parents.reduce((total, parent) => total + parent.x, 0) / parents.length;
    const childTop = Math.min(...children.map((child) => child.y - 50));
    const parentBottom = Math.max(...parents.map((parent) => parent.y + 50));
    const junctionY = (parentBottom + childTop) / 2;
    const busY = Math.max(junctionY, childTop - 24);
    for (const parent of parents) routes.push({
      key: `${group.key}:parent:${parent.id}`,
      path: `M ${parent.x} ${parent.y + 50} L ${junctionX} ${junctionY}`,
      memberIds: [parent.id, ...group.children],
    });
    const childXs = children.map((child) => child.x);
    routes.push({ key: `${group.key}:junction`, path: `M ${junctionX} ${junctionY} V ${busY} M ${Math.min(junctionX, ...childXs)} ${busY} H ${Math.max(junctionX, ...childXs)}`, memberIds: [...group.parentIds, ...group.children] });
    for (const child of children) routes.push({
      key: `${group.key}:child:${child.id}`,
      path: `M ${child.x} ${busY} V ${child.y - 50}`,
      memberIds: [child.id, ...group.parentIds],
    });
  }
  return routes;
}
