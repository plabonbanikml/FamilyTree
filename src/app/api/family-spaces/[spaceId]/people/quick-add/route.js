import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { assertSpaceAccess } from "@/features/family-management/server";

export async function POST(request, context) {
  return protectedJson(async (userId) => {
    const { spaceId } = await context.params;
    const db = getPrisma();
    await assertSpaceAccess(db, spaceId, userId);

    const body = await readJson(request, 8_000);
    const name = String(body.name || "").trim();
    if (!name || name.length > 120) throw new HttpError("invalidInput", 400);

    const gender = ["male", "female"].includes(body.gender) ? body.gender : null;
    const birthYear = Number.isInteger(Number(body.birthYear)) ? Number(body.birthYear) : null;
    const deathYear = Number.isInteger(Number(body.deathYear)) ? Number(body.deathYear) : null;
    const biography = body.biography ? String(body.biography).trim().slice(0, 500) : null;
    const targetPersonId = body.targetPersonId ? String(body.targetPersonId) : null;
    const relation = String(body.relation || "none");

    return db.$transaction(async (tx) => {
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
          visibility: "FAMILY",
          birthYear,
          deathYear,
          biography,
        },
      });

      const createdEdges = [];
      if (targetPersonId && relation !== "none") {
        const target = await tx.person.findFirst({ where: { id: targetPersonId, spaceId, status: "PUBLISHED" } });
        if (!target) throw new HttpError("notFound", 404);

        if (relation === "parent") {
          createdEdges.push(await tx.relationship.create({
            data: { spaceId, fromPersonId: person.id, toPersonId: target.id, type: "PARENT" },
          }));
        } else if (relation === "child") {
          createdEdges.push(await tx.relationship.create({
            data: { spaceId, fromPersonId: target.id, toPersonId: person.id, type: "PARENT" },
          }));
        } else if (relation === "partner") {
          createdEdges.push(await tx.relationship.create({
            data: { spaceId, fromPersonId: target.id, toPersonId: person.id, type: "PARTNER" },
          }));
        } else if (relation === "sibling") {
          const parentLinks = await tx.relationship.findMany({
            where: { spaceId, toPersonId: target.id, type: { in: ["PARENT", "ADOPTIVE_PARENT"] } },
          });
          if (parentLinks.length > 0) {
            for (const link of parentLinks) {
              createdEdges.push(await tx.relationship.create({
                data: { spaceId, fromPersonId: link.fromPersonId, toPersonId: person.id, type: "PARENT" },
              }));
            }
          } else {
            createdEdges.push(await tx.relationship.create({
              data: { spaceId, fromPersonId: target.id, toPersonId: person.id, type: "REPORTED_SIBLING" },
            }));
          }
        }
      }

      await tx.familySpace.update({ where: { id: spaceId }, data: { graphRevision: { increment: 1 } } });
      await tx.auditEvent.create({
        data: { spaceId, actorId: userId, action: "quickAddPerson", detail: { personId: person.id, relation } },
      });

      return { person, relationshipsCreated: createdEdges.length };
    });
  });
}
