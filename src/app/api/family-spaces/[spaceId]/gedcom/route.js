import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { assertSpaceAccess } from "@/features/family-management/server";
import { exportSpaceToGedcom, parseGedcomToSpace } from "@/features/family-tree/utils/gedcom";
import { validateRelationship } from "@/features/family-tree/domain/relationships";

const FROM_DB_TYPE = {
  PARENT: "parent",
  ADOPTIVE_PARENT: "adoptiveParent",
  STEP_PARENT: "stepParent",
  PARTNER: "partner",
  GUARDIAN: "guardian",
  REPORTED_SIBLING: "reportedSibling",
  REPORTED_RELATIVE: "reportedRelative",
};

export async function GET(_request, context) {
  return protectedJson(async (userId) => {
    const { spaceId } = await context.params;
    const db = getPrisma();
    const membership = await assertSpaceAccess(db, spaceId, userId);
    const canReview = ["OWNER", "ADMIN"].includes(membership.role);
    const visiblePeople = canReview
      ? { status: "PUBLISHED" }
      : { status: "PUBLISHED", OR: [{ visibility: "FAMILY" }, { linkedUserId: userId }] };

    const space = await db.familySpace.findUnique({
      where: { id: spaceId },
      include: {
        persons: { where: visiblePeople, orderBy: { createdAt: "asc" } },
      },
    });
    if (!space) throw new HttpError("notFound", 404);
    const personIds = space.persons.map((person) => person.id);
    const relationships = personIds.length ? await db.relationship.findMany({ where: {
      spaceId, fromPersonId: { in: personIds }, toPersonId: { in: personIds },
    } }) : [];

    const gedcom = exportSpaceToGedcom({
      name: space.name,
      persons: space.persons.map((p) => ({
        id: p.id,
        uid: p.uid || "",
        name: p.name,
        gender: p.gender || undefined,
        birthYear: p.birthYear || undefined,
        deathYear: p.deathYear || undefined,
        biography: p.biography || undefined,
        draft: false,
      })),
      relationships: relationships.map((r) => ({
        id: r.id,
        from: r.fromPersonId,
        to: r.toPersonId,
        type: FROM_DB_TYPE[r.type] || "reportedRelative",
      })),
    });

    return { spaceName: space.name, gedcom, count: space.persons.length };
  });
}

export async function POST(request, context) {
  return protectedJson(async (userId) => {
    const { spaceId } = await context.params;
    const db = getPrisma();
    await assertSpaceAccess(db, spaceId, userId, ["OWNER", "ADMIN"]);

    const body = await readJson(request, 250_000);
    const gedcomText = String(body.gedcom || "");
    if (!gedcomText.trim()) throw new HttpError("invalidInput", 400);

    const parsed = parseGedcomToSpace(gedcomText, body.name || "Imported GEDCOM", userId);

    return db.$transaction(async (tx) => {
      const published = await tx.person.findMany({
        where: { spaceId, status: "PUBLISHED" },
        select: { id: true },
      });
      const publishedIds = published.map((person) => person.id);
      const existingRelationships = publishedIds.length ? await tx.relationship.findMany({
        where: { spaceId, fromPersonId: { in: publishedIds }, toPersonId: { in: publishedIds } },
        select: { fromPersonId: true, toPersonId: true, type: true },
      }) : [];
      const graph = {
        persons: published.map(({ id }) => ({ id, draft: false })),
        relationships: existingRelationships.map((edge) => ({
          from: edge.fromPersonId,
          to: edge.toPersonId,
          type: FROM_DB_TYPE[edge.type],
        })),
      };
      const idMap = new Map();
      for (const p of parsed.persons) {
        const created = await tx.person.create({
          data: {
            spaceId,
            createdById: userId,
            uid: `${p.uid}-${Date.now().toString(36).slice(-3)}`,
            name: p.name,
            gender: p.gender || null,
            lang: p.lang || "en",
            status: "PUBLISHED",
            visibility: "FAMILY",
            birthYear: p.birthYear || null,
            deathYear: p.deathYear || null,
            biography: p.biography || null,
          },
        });
        idMap.set(p.id, created.id);
        graph.persons.push({ id: created.id, draft: false });
      }

      let importedLinks = 0;
      for (const r of parsed.relationships) {
        const fromPersonId = idMap.get(r.from);
        const toPersonId = idMap.get(r.to);
        const edgeType = r.type;
        const error = validateRelationship(graph, { from: fromPersonId, to: toPersonId, type: edgeType });
        if (error === "duplicateRelationship") continue;
        if (error) throw new HttpError(error, 400);
        const type = edgeType === "partner" ? "PARTNER" : "PARENT";
        await tx.relationship.create({ data: { spaceId, fromPersonId, toPersonId, type } });
        graph.relationships.push({ from: fromPersonId, to: toPersonId, type: edgeType });
        importedLinks++;
      }

      await tx.familySpace.update({ where: { id: spaceId }, data: { graphRevision: { increment: 1 } } });
      return { importedPeople: parsed.persons.length, importedLinks };
    });
  });
}
