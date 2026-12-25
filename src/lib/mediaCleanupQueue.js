import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const MEDIA_DIRECTORIES = {
  vault: "vault-attachments",
  memorial: "memorial-media",
};
const STORAGE_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]+$/i;
const PENDING_FILE = /^(vault|memorial)--([0-9a-f-]{36}\.[a-z0-9]+)\.pending$/i;

function paths(kind, storageKey, root) {
  if (!MEDIA_DIRECTORIES[kind] || !STORAGE_KEY.test(storageKey)) {
    throw new Error("Invalid media cleanup target");
  }
  const storageRoot = resolve(root, "storage");
  return {
    queueDirectory: join(storageRoot, "media-cleanup-queue"),
    queueFile: join(storageRoot, "media-cleanup-queue", `${kind}--${storageKey}.pending`),
    mediaFile: join(storageRoot, MEDIA_DIRECTORIES[kind], storageKey),
  };
}

export async function queueMediaCleanup(kind, storageKey, { root = process.cwd() } = {}) {
  const target = paths(kind, storageKey, root);
  await mkdir(target.queueDirectory, { recursive: true });
  try {
    await writeFile(target.queueFile, "", { flag: "wx", flush: true });
  } catch (error) {
    if (error?.code !== "EEXIST") throw error;
  }
}

export async function queueMediaCleanupFiles(kind, storageKeys, options) {
  for (const key of new Set(storageKeys.filter(Boolean))) {
    await queueMediaCleanup(kind, key, options);
  }
}

async function isReferenced(db, kind, storageKey) {
  if (kind === "memorial") {
    return (await db.memorialMedia.count({ where: { storageKey } })) > 0;
  }
  const [attachmentCount, evidenceCount] = await Promise.all([
    db.vaultAttachment.count({ where: { storageKey } }),
    db.vaultReleaseCase.count({ where: { evidenceStorageKey: storageKey } }),
  ]);
  return attachmentCount > 0 || evidenceCount > 0;
}

export async function processMediaCleanupFile(db, kind, storageKey, { root = process.cwd() } = {}) {
  const target = paths(kind, storageKey, root);
  if (await isReferenced(db, kind, storageKey)) return "referenced";
  try {
    await unlink(target.mediaFile);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  try {
    await unlink(target.queueFile);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  return "removed";
}

export async function retryPendingMediaCleanup(db, { root = process.cwd() } = {}) {
  const queueDirectory = resolve(root, "storage", "media-cleanup-queue");
  let files;
  try {
    files = await readdir(queueDirectory);
  } catch (error) {
    if (error?.code === "ENOENT") return { removed: 0, referenced: 0, failed: 0 };
    throw error;
  }
  const result = { removed: 0, referenced: 0, failed: 0 };
  for (const fileName of files) {
    const match = PENDING_FILE.exec(fileName);
    if (!match || !STORAGE_KEY.test(match[2])) continue;
    try {
      const status = await processMediaCleanupFile(db, match[1], match[2], { root });
      result[status] += 1;
    } catch (error) {
      result.failed += 1;
      console.error("Media cleanup retry failed:", error);
    }
  }
  return result;
}
