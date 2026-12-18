import { validateRelationship } from "./relationships.js";

// Plans a reviewed merge without changing either input graph. Identical links collapse;
// contradictory links stop the merge so a reviewer can correct them first.
export function planPersonMerge(graph, sourceId, targetId) {
  if (sourceId === targetId) throw new Error("mergeConflict");
  const kept = graph.relationships.filter((edge) => edge.from !== sourceId && edge.to !== sourceId);
  const removed = graph.relationships.filter((edge) => edge.from === sourceId || edge.to === sourceId);
  const planned = [];
  let duplicates = 0;
  const working = { persons: graph.persons.filter((person) => person.id !== sourceId), relationships: [...kept] };
  for (const edge of removed) {
    const next = { ...edge, from: edge.from === sourceId ? targetId : edge.from, to: edge.to === sourceId ? targetId : edge.to };
    if (next.from === next.to) {
      if (["parent", "adoptiveParent", "stepParent", "guardian"].includes(next.type)) throw new Error("mergeConflict");
      duplicates++;
      continue;
    }
    const error = validateRelationship(working, next);
    if (error === "duplicateRelationship") { duplicates++; continue; }
    if (error) throw new Error("mergeConflict");
    planned.push(next);
    working.relationships.push(next);
  }
  return { removedIds: removed.map((edge) => edge.id), planned, duplicates };
}
