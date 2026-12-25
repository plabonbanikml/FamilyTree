import test from "node:test";
import assert from "node:assert/strict";
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { queueMediaCleanup, retryPendingMediaCleanup } from "../../src/lib/mediaCleanupQueue.js";

const KEY = "123e4567-e89b-42d3-a456-426614174000.jpg";

test("pending media survives while referenced and is removed on a later retry", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "family-media-cleanup-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const directory = join(root, "storage", "memorial-media");
  const file = join(directory, KEY);
  const pending = join(root, "storage", "media-cleanup-queue", `memorial--${KEY}.pending`);
  await mkdir(directory, { recursive: true });
  await writeFile(file, "fictional media");
  await queueMediaCleanup("memorial", KEY, { root });

  let referenced = true;
  const db = { memorialMedia: { count: async () => Number(referenced) } };
  assert.deepEqual(await retryPendingMediaCleanup(db, { root }), {
    removed: 0, referenced: 1, failed: 0,
  });
  assert.equal(await readFile(file, "utf8"), "fictional media");
  await access(pending);

  referenced = false;
  assert.deepEqual(await retryPendingMediaCleanup(db, { root }), {
    removed: 1, referenced: 0, failed: 0,
  });
  await assert.rejects(access(file), { code: "ENOENT" });
  await assert.rejects(access(pending), { code: "ENOENT" });
});

test("database failure keeps the pending deletion and invalid keys are rejected", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "family-media-cleanup-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await queueMediaCleanup("vault", KEY, { root });
  const db = {
    vaultAttachment: { count: async () => { throw new Error("database unavailable"); } },
    vaultReleaseCase: { count: async () => 0 },
  };
  const oldError = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(await retryPendingMediaCleanup(db, { root }), {
      removed: 0, referenced: 0, failed: 1,
    });
  } finally {
    console.error = oldError;
  }
  await access(join(root, "storage", "media-cleanup-queue", `vault--${KEY}.pending`));
  await assert.rejects(queueMediaCleanup("vault", "../other.jpg", { root }));
});
