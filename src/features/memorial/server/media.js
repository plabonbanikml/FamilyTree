import "server-only";
import { randomUUID, createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { HttpError } from "@/lib/httpError";
import { getPrisma } from "@/lib/prisma";
import { processMediaCleanupFile, queueMediaCleanup, queueMediaCleanupFiles } from "@/lib/mediaCleanupQueue";

export const MEMORIAL_MEDIA_STORAGE_DIR = resolve(
  process.cwd(),
  "storage",
  "memorial-media"
);

export async function saveInlineMemorialMedia(entryId, item) {
  const url = typeof item?.url === "string" ? item.url : "";
  if (!url.startsWith("data:")) return null;
  const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/is.exec(url);
  if (!match) throw new HttpError("unsupportedFileType", 400);
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) {
    throw new HttpError("fileTooLarge", 400);
  }
  await mkdir(MEMORIAL_MEDIA_STORAGE_DIR, { recursive: true });
  const ext =
    match[1] === "image/png"
      ? "png"
      : match[1] === "image/webp"
        ? "webp"
        : "jpg";
  const storageKey = `${randomUUID()}.${ext}`;
  await writeFile(join(MEMORIAL_MEDIA_STORAGE_DIR, storageKey), buffer);
  return {
    entryId,
    kind: "IMAGE",
    fileName: String(item.name || `image.${ext}`).slice(0, 200),
    mimeType: match[1],
    sizeBytes: buffer.length,
    storageKey,
    sha256: createHash("sha256").update(buffer).digest("hex"),
  };
}

export async function removeMemorialMedia(storageKey) {
  if (!storageKey) return;
  try {
    await queueMediaCleanup("memorial", storageKey);
    await processMediaCleanupFile(getPrisma(), "memorial", storageKey);
  } catch (err) {
    console.error("Memorial media cleanup warning:", err?.message || err);
  }
}

export async function queueMemorialMediaFiles(storageKeys = []) {
  await queueMediaCleanupFiles("memorial", storageKeys);
}

export async function cleanupMemorialMediaFiles(storageKeys = []) {
  await Promise.all([...new Set(storageKeys.filter(Boolean))].map(removeMemorialMedia));
}
