import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { assertSpaceAccess } from "@/features/family-management/server";
import { parsePersonDetails } from "@/features/family-tree/domain/personDetails";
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

const TO_DB_TYPE = {
  parent: "PARENT",
  adoptiveParent: "ADOPTIVE_PARENT",
  partner: "PARTNER",
  reportedSibling: "REPORTED_SIBLING",
};

export async function POST(request, context) {
  return protectedJson(async (userId) => {
    const { spaceId } = await context.params;
    const db = getPrisma();

    const body = await readJson(request, 8_000);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 120) throw new HttpError("invalidInput", 400);

    const gender = ["male", "female"].includes(body.gender) ? body.gender : null;
    let details;
    try {
      details = parsePersonDetails({
        birthYear: body.birthYear,
        deathYear: body.deathYear,
        biography: body.biography,
      });
    } catch {
      throw new HttpError("invalidInput", 400);
    }
    const targetPersonId = typeof body.targetPersonId === "string" && body.targetPersonId ? body.targetPersonId : null;
    const relation = String(body.relation || "none");
    if (!["none", "parent", "child", "partner", "sibling"].includes(relation) || (relation !== "none" && !targetPersonId)) {
      throw new HttpError("invalidInput", 400);
    }

    return db.$transaction(async (tx) => {
      await assertSpaceAccess(tx, spaceId, userId, ["OWNER", "ADMIN"]);
      const target = targetPersonId && relation !== "none"
        ? await tx.person.findFirst({ where: { id: targetPersonId, spaceId, status: "PUBLISHED" }, select: { id: true } })
        : null;
      if (relation !== "none" && !target) throw new HttpError("notFound", 404);

      const uid = `FT-${Math.floor(1000 + Math.random() * 9000)}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
      const person = await tx.person.create({
        data: {
          spaceId,
          createdById: userId,
          uid,
          name,
          gender,
          lang: /[\u0980-\u09ff]/.test(name) ? "bn" : "en",
          status: "PUBLISHED",
          ...details,
        },
      });

      const proposedEdges = [];
      if (target) {
        if (relation === "parent") {
          proposedEdges.push({ from: person.id, to: target.id, type: "parent" });
        } else if (relation === "child") {
          proposedEdges.push({ from: target.id, to: person.id, type: "parent" });
        } else if (relation === "partner") {
          proposedEdges.push({ from: target.id, to: person.id, type: "partner" });
        } else if (relation === "sibling") {
          const parentLinks = await tx.relationship.findMany({
            where: { spaceId, toPersonId: target.id, type: { in: ["PARENT", "ADOPTIVE_PARENT"] } },
          });
          if (parentLinks.length > 0) {
            for (const link of parentLinks) {
              proposedEdges.push({ from: link.fromPersonId, to: person.id, type: FROM_DB_TYPE[link.type] });
            }
          } else {
            proposedEdges.push({ from: target.id, to: person.id, type: "reportedSibling" });
          }
        }
      }

      if (proposedEdges.length) {
        const [people, relationships] = await Promise.all([
          tx.person.findMany({ where: { spaceId, status: "PUBLISHED" }, select: { id: true } }),
          tx.relationship.findMany({ where: { spaceId }, select: { id: true, fromPersonId: true, toPersonId: true, type: true } }),
        ]);
        const graph = {
          persons: people.map(({ id }) => ({ id, draft: false })),
          relationships: relationships.map((edge) => ({
            id: edge.id, from: edge.fromPersonId, to: edge.toPersonId, type: FROM_DB_TYPE[edge.type],
          })),
        };
        for (const edge of proposedEdges) {
          const error = validateRelationship(graph, edge);
          if (error) throw new HttpError(error, 400);
          graph.relationships.push({ ...edge, id: `new-${graph.relationships.length}` });
          await tx.relationship.create({
            data: { spaceId, fromPersonId: edge.from, toPersonId: edge.to, type: TO_DB_TYPE[edge.type] },
          });
        }
      }

      await tx.familySpace.update({ where: { id: spaceId }, data: { graphRevision: { increment: 1 } } });
      await tx.auditEvent.create({
        data: { spaceId, actorId: userId, action: "quickAddPerson", detail: { personId: person.id, relation } },
      });

      return { person, relationshipsCreated: proposedEdges.length };
    });
  });
}
