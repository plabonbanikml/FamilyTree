import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { assertSpaceAccess } from "@/features/family-management/server";
import { exportSpaceToGedcom, parseGedcomToSpace } from "@/features/family-tree/utils/gedcom";
import { validateRelationship } from "@/features/family-tree/domain/relationships";
import { parsePersonDetails } from "@/features/family-tree/domain/personDetails";
import { TO_DB_TYPE, safeEdge, visiblePersonWhere } from "@/features/family-tree/server/tree";

async function readRelationships(db, spaceId, visiblePeople) {
  const edges = await db.relationship.findMany({
    where: { spaceId, fromPerson: visiblePeople, toPerson: visiblePeople },
    select: { fromPersonId: true, toPersonId: true, type: true },
  });
  return edges.map(safeEdge);
}

export async function exportFamilyGedcom(userId, spaceId) {
  const db = getPrisma();
  // Read people and links from the same snapshot, scoped to the viewer.
  const space = await db.$transaction(async (tx) => {
    const membership = await assertSpaceAccess(tx, spaceId, userId);
    const visiblePeople = visiblePersonWhere(userId, ["OWNER", "ADMIN"].includes(membership.role));
    const family = await tx.familySpace.findUnique({
      where: { id: spaceId },
      select: {
        name: true,
        persons: {
          where: visiblePeople,
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true, uid: true, name: true, gender: true, visibility: true,
            birthYear: true, deathYear: true, biography: true,
          },
        },
      },
    });
    if (!family) throw new HttpError("notFound", 404);
    return { ...family, relationships: await readRelationships(tx, spaceId, visiblePeople) };
  }, { isolationLevel: "RepeatableRead" });
  return { spaceName: space.name, gedcom: exportSpaceToGedcom(space), count: space.persons.length };
}

async function insertRows(model, rows) {
  // Bound individual SQL statements while keeping the whole import atomic.
  for (let start = 0; start < rows.length; start += 500) {
    await model.createMany({ data: rows.slice(start, start + 500) });
  }
}

export async function importFamilyGedcom(userId, spaceId, body) {
  const db = getPrisma();
  await assertSpaceAccess(db, spaceId, userId, ["OWNER", "ADMIN"]);
  if (typeof body.gedcom !== "string" || !body.gedcom.trim()) throw new HttpError("invalidInput", 400);
  const idMap = new Map();
  let parsed;
  let people;
  try {
    parsed = parseGedcomToSpace(body.gedcom, body.name, userId);
    people = parsed.persons.map((person) => {
      if (person.name.length > 120) throw new Error("invalidInput");
      const id = randomUUID();
      idMap.set(person.id, id);
      return {
        id, spaceId, createdById: userId, status: "PUBLISHED",
        uid: person.uid, name: person.name, gender: person.gender ?? null, lang: person.lang,
        ...parsePersonDetails(person),
      };
    });
  } catch (error) {
    if (["missingPerson", "selfRelationship"].includes(error.message)) throw new HttpError(error.message, 400);
    throw new HttpError("invalidInput", 400);
  }

  return db.$transaction(async (tx) => {
    await assertSpaceAccess(tx, spaceId, userId, ["OWNER", "ADMIN"]);
    const existing = await tx.person.findMany({
      where: { spaceId },
      select: { id: true, uid: true, status: true },
    });
    const usedUids = new Set(existing.map((person) => person.uid?.toLowerCase()));
    for (const person of people) {
      if (person.uid.length > 64 || usedUids.has(person.uid.toLowerCase())) {
        person.uid = `${person.uid.slice(0, 50)}-${person.id.slice(0, 12)}`;
      }
      usedUids.add(person.uid.toLowerCase());
    }
    const graph = {
      persons: [...existing.filter((person) => person.status === "PUBLISHED"), ...people],
      relationships: await readRelationships(tx, spaceId, { status: "PUBLISHED" }),
    };
    const links = [];
    for (const edge of parsed.relationships) {
      const from = idMap.get(edge.from);
      const to = idMap.get(edge.to);
      const link = { from, to, type: edge.type };
      const error = validateRelationship(graph, link);
      if (error === "duplicateRelationship") continue;
      if (error) throw new HttpError(error, 400);
      graph.relationships.push(link);
      links.push({ spaceId, fromPersonId: from, toPersonId: to, type: TO_DB_TYPE[edge.type] });
    }
    await insertRows(tx.person, people);
    await insertRows(tx.relationship, links);
    await tx.familySpace.update({ where: { id: spaceId }, data: { graphRevision: { increment: 1 } } });
    await tx.auditEvent.create({ data: { spaceId, actorId: userId, action: "gedcomImported" } });
    return { importedPeople: people.length, importedLinks: links.length };
  }, { timeout: 30_000, isolationLevel: "Serializable" });
}
