require("dotenv/config");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { access, mkdir, mkdtemp, readFile, rm, writeFile } = require("node:fs/promises");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

const testUrl = process.env.AUTH_VERIFY_DATABASE_URL;
if (!testUrl || !process.env.DATABASE_URL ||
    new URL(testUrl).pathname === new URL(process.env.DATABASE_URL).pathname) {
  throw new Error("AUTH_VERIFY_DATABASE_URL must name a separate disposable database");
}

async function main() {
  const { queueMediaCleanup, retryPendingMediaCleanup } = await import("../src/lib/mediaCleanupQueue.js");
  const db = new PrismaClient({ adapter: new PrismaMariaDb(testUrl) });
  const root = await mkdtemp(join(tmpdir(), "family-media-db-"));
  const storageKey = `${randomUUID()}.jpg`;
  const file = join(root, "storage", "memorial-media", storageKey);
  let user;
  let space;
  try {
    user = await db.user.create({ data: {
      email: `cleanup-${randomUUID()}@example.invalid`, displayName: "Fictional Cleanup Tester",
    } });
    space = await db.familySpace.create({ data: { name: "Fictional Cleanup Space", ownerId: user.id } });
    const profile = await db.memorialProfile.create({ data: {
      ownerUserId: user.id, spaceId: space.id, displayName: "Fictional Tester",
    } });
    const entry = await db.memorialEntry.create({ data: {
      profileId: profile.id, title: "Fictional image", summary: "Test only",
    } });
    const media = await db.memorialMedia.create({ data: {
      entryId: entry.id, kind: "IMAGE", fileName: "test.jpg", mimeType: "image/jpeg",
      sizeBytes: 14, storageKey, sha256: "0".repeat(64),
    } });
    await mkdir(join(root, "storage", "memorial-media"), { recursive: true });
    await writeFile(file, "fictional image");
    await queueMediaCleanup("memorial", storageKey, { root });
    assert.deepEqual(await retryPendingMediaCleanup(db, { root }), {
      removed: 0, referenced: 1, failed: 0,
    });
    assert.equal(await readFile(file, "utf8"), "fictional image");
    await db.memorialMedia.delete({ where: { id: media.id } });
    assert.deepEqual(await retryPendingMediaCleanup(db, { root }), {
      removed: 1, referenced: 0, failed: 0,
    });
    await assert.rejects(access(file), { code: "ENOENT" });
    console.log("Media cleanup database reference and retry flow passed.");
  } finally {
    if (space) await db.familySpace.delete({ where: { id: space.id } });
    if (user) await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
    await rm(root, { recursive: true, force: true });
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
