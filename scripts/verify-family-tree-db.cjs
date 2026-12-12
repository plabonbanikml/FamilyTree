require("dotenv/config");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const db = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL) });
const ROLLBACK = Symbol("verification complete");

async function main() {
  const models = ["user", "familySpace", "membership", "person", "relationship", "invitation", "joinAttemptBucket", "personClaim", "relationshipProposal", "auditEvent", "notification"];
  const before = await Promise.all(models.map((model) => db[model].count()));
  try {
    await db.$transaction(async (tx) => {
      const suffix = randomUUID();
      const user = await tx.user.create({ data: {
        email: `verify-${suffix}@example.invalid`, displayName: "Fictional verifier",
      } });
      const spaces = await Promise.all(["First", "Second"].map((name) => tx.familySpace.create({ data: {
        name, ownerId: user.id,
      } })));
      await tx.membership.create({ data: { spaceId: spaces[0].id, userId: user.id, role: "OWNER", status: "ACTIVE" } });
      const bucket = await tx.joinAttemptBucket.create({ data: { userId: user.id, attempts: 1 } });
      assert.equal(bucket.attempts, 1);
      const incremented = await tx.joinAttemptBucket.update({ where: { userId: user.id }, data: { attempts: { increment: 1 } } });
      assert.equal(incremented.attempts, 2);
      await assert.rejects(tx.membership.create({ data: {
        spaceId: spaces[0].id, userId: user.id, role: "MEMBER", status: "ACTIVE",
      } }));
      const first = await tx.person.create({ data: {
        spaceId: spaces[0].id, name: "Parent", status: "PUBLISHED", createdById: user.id,
      } });
      const second = await tx.person.create({ data: {
        spaceId: spaces[1].id, name: "Child", status: "PUBLISHED", createdById: user.id,
      } });
      assert.equal(first.createdById, user.id);
      await assert.rejects(tx.relationship.create({ data: {
        spaceId: spaces[0].id, fromPersonId: first.id, toPersonId: second.id, type: "PARENT",
      } }));
      assert.equal(await tx.relationship.count({ where: { spaceId: spaces[0].id } }), 0);
      const merged = await tx.person.create({ data: { spaceId: spaces[0].id, name: "Old duplicate", status: "MERGED",
        visibility: "RESTRICTED", birthYear: 1940, mergedIntoId: first.id } });
      assert.equal(merged.mergedIntoId, first.id);
      await tx.familySpace.delete({ where: { id: spaces[0].id } });
      assert.equal(await tx.person.count({ where: { spaceId: spaces[0].id } }), 0, "merged people must cascade with a deleted space");
      throw ROLLBACK;
    });
  } catch (error) {
    if (error !== ROLLBACK) throw error;
  }
  const user = await db.user.create({ data: {
    email: `verify-concurrent-${randomUUID()}@example.invalid`, displayName: "Fictional concurrent verifier",
  } });
  const target = await db.user.create({ data: {
    email: `verify-target-${randomUUID()}@example.invalid`, displayName: "Fictional target",
  } });
  let space;
  try {
    space = await db.familySpace.create({ data: { name: "Concurrent review", ownerId: user.id } });
    await db.membership.create({ data: { spaceId: space.id, userId: user.id, status: "PENDING" } });
    await db.membership.create({ data: { spaceId: space.id, userId: target.id, status: "ACTIVE" } });
    const decisions = await Promise.all(["APPROVED", "DECLINED"].map((status) => db.membership.updateMany({
      where: { spaceId: space.id, userId: user.id, status: "PENDING" }, data: { status },
    })));
    assert.deepEqual(decisions.map((result) => result.count).sort(), [0, 1], "only one concurrent decision may win");
    const invitation = await db.invitation.create({ data: {
      spaceId: space.id, sentById: user.id, targetUserId: target.id,
      codeHash: randomUUID().replaceAll("-", "").repeat(2),
      expiresAt: new Date(Date.now() + 60_000),
    } });
    const invitationDecisions = await Promise.all(["USED", "REVOKED"].map((status) => db.invitation.updateMany({
      where: { id: invitation.id, status: "OPEN" }, data: { status },
    })));
    assert.deepEqual(invitationDecisions.map((result) => result.count).sort(), [0, 1], "only one invitation decision may win");
    const person = await db.person.create({ data: { spaceId: space.id, name: "Claimable relative", status: "PUBLISHED" } });
    const claim = await db.personClaim.create({ data: { spaceId: space.id, personId: person.id, userId: target.id } });
    const claimDecisions = await Promise.all(["CONFIRMED", "DECLINED"].map((status) => db.personClaim.updateMany({
      where: { id: claim.id, status: "PENDING" }, data: { status },
    })));
    assert.deepEqual(claimDecisions.map((result) => result.count).sort(), [0, 1], "only one claim decision may win");
    await db.joinAttemptBucket.create({ data: { userId: target.id, attempts: 1 } });
    await Promise.all(Array.from({ length: 10 }, () => db.joinAttemptBucket.update({
      where: { userId: target.id }, data: { attempts: { increment: 1 } },
    })));
    assert.equal((await db.joinAttemptBucket.findUnique({ where: { userId: target.id } })).attempts, 11);
  } finally {
    if (space) await db.familySpace.delete({ where: { id: space.id } });
    await db.user.delete({ where: { id: target.id } });
    await db.user.delete({ where: { id: user.id } });
  }
  const after = await Promise.all(models.map((model) => db[model].count()));
  assert.deepEqual(after, before, "verification must leave all application tables unchanged");
  console.log(`Application rows before/after verification: ${before.reduce((sum, count) => sum + count, 0)}/${after.reduce((sum, count) => sum + count, 0)}`);
  console.log("Family Tree database constraints passed; fictional verification rows rolled back.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
