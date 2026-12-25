import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { isActiveSpaceMember } from "@/lib/activeSpaces";
import { processMediaCleanupFile, queueMediaCleanup, queueMediaCleanupFiles } from "@/lib/mediaCleanupQueue";
import {
  MAX_VAULT_FILE_BYTES,
  detectAllowedFileMime,
} from "@/lib/vaultCrypto";

export const VAULT_STORAGE_DIR = resolve(
  process.cwd(),
  "storage",
  "vault-attachments"
);
export const MAX_ATTACHMENTS_PER_ITEM = 5;

export async function savePrivateVaultFile(file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new HttpError("invalidFile", 400);
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length === 0 || buffer.length > MAX_VAULT_FILE_BYTES) {
    throw new HttpError("fileTooLarge", 400);
  }
  const detected = detectAllowedFileMime(buffer);
  if (!detected) {
    throw new HttpError("unsupportedFileType", 400);
  }
  await mkdir(VAULT_STORAGE_DIR, { recursive: true });
  const storageKey = `${randomUUID()}.${detected.ext}`;
  const fullPath = join(VAULT_STORAGE_DIR, storageKey);
  await writeFile(fullPath, buffer);
  return {
    originalName: String(file.name || `attachment.${detected.ext}`).slice(0, 200),
    mimeType: detected.mime,
    sizeBytes: buffer.length,
    storageKey,
    sha256: createHash("sha256").update(buffer).digest("hex"),
  };
}

export async function removePrivateVaultFile(storageKey) {
  if (!storageKey) return;
  try {
    await queueMediaCleanup("vault", storageKey);
    await processMediaCleanupFile(getPrisma(), "vault", storageKey);
  } catch (err) {
    console.error("Vault file cleanup warning:", err?.message || err);
  }
}

export async function queuePrivateVaultFiles(storageKeys = []) {
  await queueMediaCleanupFiles("vault", storageKeys);
}

export async function cleanupPrivateVaultFiles(storageKeys = []) {
  const uniqueKeys = [...new Set(storageKeys.filter(Boolean))];
  await Promise.all(
    uniqueKeys.map((storageKey) => removePrivateVaultFile(storageKey))
  );
  return { cleaned: uniqueKeys.length };
}

export function resolveSafeVaultFilePath(storageKey) {
  if (!storageKey || storageKey.includes("..") || storageKey.includes("/") || storageKey.includes("\\")) {
    throw new HttpError("notFound", 404);
  }
  return join(VAULT_STORAGE_DIR, storageKey);
}

export async function addVaultItemAttachment(userId, itemId, file) {
  const db = getPrisma();
  const item = await db.vaultItem.findUnique({
    where: { id: itemId },
    include: {
      vault: { include: { releaseCase: true } },
      attachments: { select: { id: true } },
    },
  });
  if (!item || item.vault.ownerUserId !== userId) {
    throw new HttpError("notFound", 404);
  }
  const status = item.vault.releaseCase?.status || "ACTIVE";
  if (status === "VERIFYING" || status === "COOLING") {
    throw new HttpError("editLockedDuringReport", 409);
  }
  if (item.attachments.length >= MAX_ATTACHMENTS_PER_ITEM) {
    throw new HttpError("maxAttachmentsReached", 400);
  }

  const saved = await savePrivateVaultFile(file);
  try {
    const attachment = await db.$transaction(async (tx) => {
      const count = await tx.vaultAttachment.count({ where: { itemId } });
      if (count >= MAX_ATTACHMENTS_PER_ITEM) {
        throw new HttpError("maxAttachmentsReached", 400);
      }
      return tx.vaultAttachment.create({
        data: {
          itemId,
          originalName: saved.originalName,
          mimeType: saved.mimeType,
          sizeBytes: saved.sizeBytes,
          storageKey: saved.storageKey,
          sha256: saved.sha256,
        },
      });
    });
    return {
      id: attachment.id,
      itemId: attachment.itemId,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      createdAt: attachment.createdAt.toISOString(),
    };
  } catch (err) {
    await removePrivateVaultFile(saved.storageKey);
    throw err;
  }
}

export async function deleteVaultItemAttachment(userId, attachmentId) {
  const db = getPrisma();
  const attachment = await db.vaultAttachment.findUnique({
    where: { id: attachmentId },
    include: {
      item: {
        include: { vault: { include: { releaseCase: true } } },
      },
    },
  });
  if (!attachment || attachment.item.vault.ownerUserId !== userId) {
    throw new HttpError("notFound", 404);
  }
  const status = attachment.item.vault.releaseCase?.status || "ACTIVE";
  if (status === "VERIFYING" || status === "COOLING") {
    throw new HttpError("editLockedDuringReport", 409);
  }

  await queuePrivateVaultFiles([attachment.storageKey]);
  await db.vaultAttachment.delete({ where: { id: attachmentId } });
  await removePrivateVaultFile(attachment.storageKey);
  return { deleted: true };
}

export async function getAuthorizedVaultAttachmentFile(userId, attachmentId) {
  const db = getPrisma();
  const attachment = await db.vaultAttachment.findUnique({
    where: { id: attachmentId },
    include: {
      item: {
        include: {
          recipients: true,
          vault: { include: { releaseCase: true, roles: true } },
        },
      },
    },
  });
  if (!attachment) throw new HttpError("notFound", 404);

  const { item } = attachment;
  const { vault } = item;
  const isOwner = vault.ownerUserId === userId;
  let allowed = isOwner;

  if (!allowed) {
    const role = vault.roles.find(
      (r) =>
        r.userId === userId &&
        r.role === "BENEFICIARY" &&
        r.acceptanceStatus === "ACCEPTED"
    );
    const active = await isActiveSpaceMember(db, vault.spaceId, userId);
    const isRecipient = item.recipients.some(
      (r) => r.beneficiaryUserId === userId
    );
    const keyOk = !vault.requireAccessKey || Boolean(role?.accessKeyVerifiedAt);
    const status = vault.releaseCase?.status || "ACTIVE";
    const isReleased = status === "RELEASED" && !vault.releaseCase?.disputedAt;
    const ruleOk =
      Boolean(item.manualReleasedAt) ||
      (isReleased &&
        item.releaseRule !== "NEVER" &&
        (item.releaseRule !== "DATE" ||
          Boolean(item.releaseDate && new Date() >= item.releaseDate)) &&
        (item.releaseRule !== "MANUAL" || Boolean(item.manualReleasedAt)));
    allowed = Boolean(role && active && isRecipient && keyOk && ruleOk);
  }

  if (!allowed) throw new HttpError("forbidden", 403);

  try {
    const bytes = await readFile(resolveSafeVaultFilePath(attachment.storageKey));
    const safeName = attachment.originalName.replace(/["\r\n]/g, "_");
    return { bytes, mimeType: attachment.mimeType, safeName };
  } catch {
    throw new HttpError("notFound", 404);
  }
}

export async function getAuthorizedVaultEvidenceFile(userId, caseId) {
  const db = getPrisma();
  const rc = await db.vaultReleaseCase.findUnique({
    where: { id: caseId },
    include: { vault: { include: { roles: true } } },
  });
  if (!rc || !rc.evidenceStorageKey) {
    throw new HttpError("notFound", 404);
  }

  const isOwner = rc.vault.ownerUserId === userId;
  const isReporter = rc.reporterUserId === userId;
  const isVerifier =
    rc.vault.roles.some(
      (r) =>
        r.userId === userId &&
        r.role === "TRUSTED_VERIFIER" &&
        r.acceptanceStatus === "ACCEPTED"
    ) && (await isActiveSpaceMember(db, rc.vault.spaceId, userId));

  if (!isOwner && !isReporter && !isVerifier) {
    throw new HttpError("forbidden", 403);
  }

  try {
    const bytes = await readFile(resolveSafeVaultFilePath(rc.evidenceStorageKey));
    const safeName = String(rc.evidenceName || "evidence").replace(/["\r\n]/g, "_");
    return { bytes, safeName };
  } catch {
    throw new HttpError("notFound", 404);
  }
}
