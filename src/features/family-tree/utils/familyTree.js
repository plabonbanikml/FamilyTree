export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 2;
const NODE_SPACING = 212;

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
  // Keep same-generation partners adjacent and center remarried hubs between spouses
  // ([Spouse1, Hub, Spouse2]) so children from each marriage align cleanly underneath without crossing.
  for (const row of rows.values()) {
    if (row.length < 3) continue;
    const byId = new Map(row.map((member) => [member.id, member]));
    const sameRowSpouses = (member) => (member.spouseIds || []).filter((id) => byId.has(id));
    const placed = new Set();
    const grouped = [];

    // First place any multi-spouse hubs with Spouse1 on left and remaining spouses on right
    const hubs = row.filter((member) => sameRowSpouses(member).length >= 2);
    const hubIds = new Set(hubs.map((member) => member.id));
    const hubSpouseIds = new Set(hubs.flatMap((member) => sameRowSpouses(member)));

    for (const member of row) {
      if (placed.has(member.id)) continue;
      if (hubSpouseIds.has(member.id) && !hubIds.has(member.id)) continue;
      if (hubIds.has(member.id)) {
        const spouses = sameRowSpouses(member).filter((id) => !placed.has(id));
        const leftSpouse = spouses[0];
        const rightSpouses = spouses.slice(1);
        if (leftSpouse) {
          placed.add(leftSpouse);
          grouped.push(byId.get(leftSpouse));
        }
        placed.add(member.id);
        grouped.push(member);
        for (const rightId of rightSpouses) {
          placed.add(rightId);
          grouped.push(byId.get(rightId));
        }
        continue;
      }
      placed.add(member.id);
      grouped.push(member);
      for (const spouseId of sameRowSpouses(member)) {
        if (!placed.has(spouseId) && !hubIds.has(spouseId)) {
          placed.add(spouseId);
          grouped.push(byId.get(spouseId));
        }
      }
    }
    for (const member of row) {
      if (!placed.has(member.id)) {
        placed.add(member.id);
        grouped.push(member);
      }
    }
    row.splice(0, row.length, ...grouped);
  }

  // Move partner groups as units in the final alignment. Sorting individual
  // members here would undo the partner grouping above.
  for (let index = 1; index < generations.length; index++) {
    const row = rows.get(generations[index]);
    if (row.length < 2) continue;
    const before = generations.slice(0, index).flatMap((generation) => rows.get(generation).map((member) => member.id));
    const neighborOrder = new Map(before.map((id, position) => [id, position]));
    const previous = new Map(row.map((member, position) => [member.id, position]));
    const byId = new Map(row.map((member) => [member.id, member]));
    const partners = new Map(row.map((member) => [member.id, new Set()]));
    for (const member of row) for (const spouseId of member.spouseIds || []) {
      if (!byId.has(spouseId)) continue;
      partners.get(member.id).add(spouseId);
      partners.get(spouseId).add(member.id);
    }
    const placed = new Set();
    const groups = [];
    for (const member of row) {
      if (placed.has(member.id)) continue;
      const pending = [member.id];
      const component = new Set();
      while (pending.length) {
        const id = pending.pop();
        if (placed.has(id)) continue;
        placed.add(id);
        component.add(id);
        pending.push(...partners.get(id));
      }
      groups.push([...component].sort((a, b) => previous.get(a) - previous.get(b)).map((id) => byId.get(id)));
    }
    const score = (group) => {
      const parentPositions = group.flatMap((member) => (member.parentIds || [])
        .filter((id) => neighborOrder.has(id)).map((id) => neighborOrder.get(id)));
      return parentPositions.length
        ? parentPositions.reduce((total, position) => total + position, 0) / parentPositions.length
        : previous.get(group[0].id);
    };
    groups.sort((a, b) => score(a) - score(b) || previous.get(a[0].id) - previous.get(b[0].id));
    row.splice(0, row.length, ...groups.flat());
  }

  const maxRowLength = Math.max(1, ...[...rows.values()].map((row) => row.length));
  const width = Math.max(920, maxRowLength * NODE_SPACING + 120);
  const height = Math.max(520, generations.length * 196 + 110);
  const positions = new Map();
  generations.forEach((generation, rowIndex) => {
    const row = rows.get(generation);
    const rowStart = (width - (row.length - 1) * NODE_SPACING) / 2;
    row.forEach((member, index) => positions.set(member.id, { x: rowStart + index * NODE_SPACING, y: 86 + rowIndex * 196 }));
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
    const key = type === "parent" ? `parent:${fromId}:${toId}` : `${type}:${[fromId, toId].sort().join(":")}`;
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
    const parentIds = [...new Set(child.parentIds || [])].filter((id) => positions.has(id)).sort();
    if (!parentIds.length || !positions.has(child.id)) continue;
    const key = `${child.generation}:${parentIds.join(":")}`;
    const group = groups.get(key) || { key, parentIds, children: [] };
    group.children.push(child.id);
    groups.set(key, group);
  }
  // Assign non-overlapping vertical bus lanes when multiple marriages/sibling groups share a generation row.
  const groupsByGen = new Map();
  for (const group of groups.values()) {
    const gen = group.key.split(":")[0];
    const list = groupsByGen.get(gen) || [];
    const parents = group.parentIds.map((id) => ({ id, ...positions.get(id) }));
    const children = group.children.map((id) => ({ id, ...positions.get(id) }));
    const junctionX = parents.reduce((total, parent) => total + parent.x, 0) / parents.length;
    const childXs = children.map((child) => child.x);
    list.push({
      group,
      parents,
      children,
      junctionX,
      childXs,
      minX: Math.min(junctionX, ...childXs),
      maxX: Math.max(junctionX, ...childXs),
    });
    groupsByGen.set(gen, list);
  }

  const routes = [];
  for (const entries of groupsByGen.values()) {
    entries.sort((a, b) => a.minX - b.minX || a.junctionX - b.junctionX);
    const laneMaxX = [];
    for (const entry of entries) {
      let lane = 0;
      while (lane < laneMaxX.length && laneMaxX[lane] + 14 > entry.minX) lane++;
      laneMaxX[lane] = entry.maxX;

      const { group, parents, children, junctionX } = entry;
      const childTop = Math.min(...children.map((child) => child.y - 54));
      const parentBottom = Math.max(...parents.map((parent) => parent.y + 54));
      const baseJunctionY = (parentBottom + childTop) / 2;
      const laneOffset = lane === 0 ? 0 : (lane % 2 === 1 ? -1 : 1) * Math.ceil(lane / 2) * 10;
      const junctionY = Math.min(childTop - 16, Math.max(parentBottom + 14, baseJunctionY + laneOffset));
      const busY = Math.min(childTop - 12, Math.max(junctionY, childTop - 22 + laneOffset * 0.5));

      const focusParent = selectedId && group.parentIds.includes(selectedId);
      const focusChild = selectedId && group.children.includes(selectedId);
      if (selectedId && !focusParent && !focusChild) continue;
      const shownParents = focusParent ? parents.filter((parent) => parent.id === selectedId) : parents;
      const shownChildren = focusChild ? children.filter((child) => child.id === selectedId) : children;
      const shownParentIds = shownParents.map((parent) => parent.id);
      const shownChildIds = shownChildren.map((child) => child.id);
      const shownChildXs = shownChildren.map((child) => child.x);

      for (const parent of shownParents) {
        routes.push({
          key: `${group.key}:parent:${parent.id}`,
          path: `M ${parent.x} ${parent.y + 54} V ${junctionY} H ${junctionX}`,
          memberIds: [parent.id, ...shownChildIds],
        });
      }
      routes.push({
        key: `${group.key}:junction`,
        path: `M ${junctionX} ${junctionY} V ${busY} M ${Math.min(junctionX, ...shownChildXs)} ${busY} H ${Math.max(junctionX, ...shownChildXs)}`,
        memberIds: [...shownParentIds, ...shownChildIds],
      });
      for (const child of shownChildren) {
        routes.push({
          key: `${group.key}:child:${child.id}`,
          path: `M ${child.x} ${busY} V ${child.y - 54}`,
          memberIds: [child.id, ...shownParentIds],
        });
      }
    }
  }
  return routes;
}
