import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { detectAllowedFileMime } from "@/lib/vaultCrypto";

const BRIDGE_PHOTO_DIR = path.join(process.cwd(), "storage", "bridge-photos");
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
const DEFAULT_LOCAL_PHOTO_ID_URL = "http://127.0.0.1:8091";
const EMBEDDING_DIM = 512;
const MODEL_NAME = "buffalo_l";

const QUALITY_ERROR_CODES = new Set([
  "no_face_detected",
  "multiple_faces_detected",
  "low_detection_confidence",
  "face_too_small",
  "image_too_small",
  "image_too_blurry",
  "poor_lighting",
]);

function getEmbeddingEncryptionKey() {
  const raw =
    process.env.VAULT_ENCRYPTION_KEY || process.env.BETTER_AUTH_SECRET || "";
  if (raw.length < 32) {
    throw new HttpError("embeddingEncryptionKeyMissing", 500);
  }
  return createHmac("sha256", raw)
    .update("familytree:bridge-face-embedding:v1")
    .digest();
}

export function encryptEmbeddingTemplate(templateObj) {
  const key = getEmbeddingEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(templateObj), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return JSON.stringify({
    alg: "aes-256-gcm",
    version: 1,
    iv: iv.toString("hex"),
    authTag: authTag.toString("hex"),
    ciphertext: ciphertext.toString("base64"),
  });
}

export function decryptEmbeddingTemplate(rawJson) {
  let envelope;
  try {
    envelope = JSON.parse(rawJson);
  } catch {
    throw new HttpError("photoReferenceCorrupted", 500);
  }
  if (
    envelope?.alg !== "aes-256-gcm" ||
    typeof envelope.iv !== "string" ||
    typeof envelope.authTag !== "string" ||
    typeof envelope.ciphertext !== "string"
  ) {
    throw new HttpError("photoReferenceCorrupted", 500);
  }
  const key = getEmbeddingEncryptionKey();
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(envelope.iv, "hex")
  );
  decipher.setAuthTag(Buffer.from(envelope.authTag, "hex"));
  let plaintext;
  try {
    plaintext = Buffer.concat([
      decipher.update(Buffer.from(envelope.ciphertext, "base64")),
      decipher.final(),
    ]);
  } catch {
    throw new HttpError("photoReferenceCorrupted", 500);
  }
  const parsed = JSON.parse(plaintext.toString("utf8"));
  if (
    parsed?.model !== MODEL_NAME ||
    !Array.isArray(parsed.embedding) ||
    parsed.embedding.length !== EMBEDDING_DIM
  ) {
    throw new HttpError("photoReferenceReenrollRequired", 400);
  }
  return parsed;
}

export function isLoopbackUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  return LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase());
}

export function getLocalPhotoIdBaseUrl() {
  const configured = String(
    process.env.LOCAL_PHOTO_ID_URL || DEFAULT_LOCAL_PHOTO_ID_URL
  )
    .trim()
    .replace(/\/+$/, "");
  if (!isLoopbackUrl(configured)) {
    throw new HttpError("localPhotoServiceMustBeLoopback", 500);
  }
  return configured;
}

function safeStoragePath(storageKey) {
  const clean = String(storageKey || "").trim();
  if (!/^[a-f0-9-]{36}\.(emb\.json|jpg|png|webp)$/i.test(clean)) {
    throw new HttpError("invalidInput", 400);
  }
  const resolved = path.resolve(BRIDGE_PHOTO_DIR, clean);
  const root = path.resolve(BRIDGE_PHOTO_DIR);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new HttpError("invalidInput", 400);
  }
  return resolved;
}

function validateImageBuffer(buffer) {
  if (!buffer || !buffer.length || buffer.length > MAX_PHOTO_BYTES) {
    throw new HttpError("fileTooLarge", 400);
  }
  const detected = detectAllowedFileMime(buffer);
  if (!detected || !ALLOWED_IMAGE_MIMES.has(detected.mime)) {
    throw new HttpError("unsupportedFileType", 400);
  }
  return detected;
}

async function callLocalBiometricService(endpointPath, payload) {
  const baseUrl = getLocalPhotoIdBaseUrl();
  let response;
  try {
    response = await fetch(`${baseUrl}${endpointPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new HttpError("localPhotoServiceOffline", 503);
  }

  const body = await response.json().catch(() => null);
  if (response.status === 422 && QUALITY_ERROR_CODES.has(body?.detail)) {
    throw new HttpError(body.detail, 422);
  }
  if (response.status === 400 && body?.detail) {
    throw new HttpError("invalidInput", 400);
  }
  if (!response.ok || !body) {
    throw new HttpError("localPhotoServiceOffline", 503);
  }
  if (
    body.biometric !== true ||
    body.engine !== "insightface" ||
    body.model !== MODEL_NAME
  ) {
    throw new HttpError("localPhotoServiceOffline", 503);
  }
  return body;
}

export async function enrollBridgeReferencePhoto(userId, cardId, buffer) {
  const cleanCardId = String(cardId || "").trim();
  if (!cleanCardId) throw new HttpError("invalidInput", 400);
  validateImageBuffer(buffer);

  const db = getPrisma();
  const card = await db.emergencyBridgeCard.findFirst({
    where: { id: cleanCardId, ownerUserId: userId },
    select: {
      id: true,
      aiPhotoIdEnabled: true,
      aiPhotoIdConsentDate: true,
      photoReferenceStorageKey: true,
    },
  });
  if (!card) throw new HttpError("notFound", 404);
  if (!card.aiPhotoIdEnabled || !card.aiPhotoIdConsentDate) {
    throw new HttpError("photoIdNotConsented", 403);
  }

  // Extract 512-dim ArcFace embedding via local InsightFace buffalo_l (strictly loopback CPU).
  // Raw source image is NOT written to disk — only the AES-256-GCM encrypted embedding template is stored.
  const embedded = await callLocalBiometricService("/embed", {
    imageBase64: buffer.toString("base64"),
  });
  if (
    !Array.isArray(embedded.embedding) ||
    embedded.embedding.length !== EMBEDDING_DIM
  ) {
    throw new HttpError("localPhotoServiceOffline", 503);
  }

  const encryptedEnvelope = encryptEmbeddingTemplate({
    version: 1,
    model: MODEL_NAME,
    embeddingDim: EMBEDDING_DIM,
    enrolledAt: new Date().toISOString(),
    detScore: embedded.detScore ?? null,
    embedding: embedded.embedding,
  });

  await mkdir(BRIDGE_PHOTO_DIR, { recursive: true });
  const newKey = `${randomUUID()}.emb.json`;
  const targetPath = safeStoragePath(newKey);
  await writeFile(targetPath, encryptedEnvelope, { encoding: "utf8", mode: 0o600 });

  try {
    await db.emergencyBridgeCard.update({
      where: { id: card.id },
      data: { photoReferenceStorageKey: newKey },
    });
  } catch (err) {
    await rm(targetPath, { force: true }).catch(() => {});
    throw err;
  }

  if (card.photoReferenceStorageKey) {
    const oldPath = safeStoragePath(card.photoReferenceStorageKey);
    await rm(oldPath, { force: true }).catch(() => {});
  }

  return {
    ok: true,
    cardId: card.id,
    hasPhotoReference: true,
    model: MODEL_NAME,
    engine: "insightface",
    biometric: true,
    detScore: embedded.detScore ?? null,
  };
}

export async function deleteBridgeReferencePhoto(userId, cardId) {
  const cleanCardId = String(cardId || "").trim();
  if (!cleanCardId) throw new HttpError("invalidInput", 400);

  const db = getPrisma();
  const card = await db.emergencyBridgeCard.findFirst({
    where: { id: cleanCardId, ownerUserId: userId },
    select: { id: true, photoReferenceStorageKey: true },
  });
  if (!card) throw new HttpError("notFound", 404);

  await db.emergencyBridgeCard.update({
    where: { id: card.id },
    data: { photoReferenceStorageKey: null },
  });

  if (card.photoReferenceStorageKey) {
    const oldPath = safeStoragePath(card.photoReferenceStorageKey);
    await rm(oldPath, { force: true }).catch(() => {});
  }

  return { ok: true, cardId: card.id, hasPhotoReference: false };
}

export async function cleanupBridgePhotoFiles(storageKeys) {
  if (!Array.isArray(storageKeys) || storageKeys.length === 0) return;
  await Promise.all(
    storageKeys.map(async (key) => {
      try {
        await rm(safeStoragePath(key), { force: true });
      } catch {
        // Ignore invalid/already-removed keys during account cleanup
      }
    })
  );
}

export async function runLocalBridgePhotoMatch(userId, cardId, probeBuffer) {
  const cleanCardId = String(cardId || "").trim();
  if (!cleanCardId) throw new HttpError("invalidInput", 400);
  validateImageBuffer(probeBuffer);

  const db = getPrisma();
  const card = await db.emergencyBridgeCard.findFirst({
    where: {
      id: cleanCardId,
      ownerUserId: userId,
      active: true,
      aiPhotoIdEnabled: true,
    },
    select: {
      id: true,
      aiPhotoIdConsentDate: true,
      photoReferenceStorageKey: true,
    },
  });
  if (!card || !card.aiPhotoIdConsentDate) {
    throw new HttpError("photoIdNotConsented", 403);
  }
  if (!card.photoReferenceStorageKey) {
    throw new HttpError("photoReferenceNotEnrolled", 400);
  }
  if (!card.photoReferenceStorageKey.toLowerCase().endsWith(".emb.json")) {
    throw new HttpError("photoReferenceReenrollRequired", 400);
  }

  let encryptedRaw;
  try {
    encryptedRaw = await readFile(
      safeStoragePath(card.photoReferenceStorageKey),
      "utf8"
    );
  } catch {
    throw new HttpError("photoReferenceNotEnrolled", 400);
  }

  const template = decryptEmbeddingTemplate(encryptedRaw);
  const result = await callLocalBiometricService("/verify", {
    referenceEmbedding: template.embedding,
    probeImageBase64: probeBuffer.toString("base64"),
  });

  if (typeof result.matched !== "boolean") {
    throw new HttpError("localPhotoServiceOffline", 503);
  }

  const similarity =
    typeof result.similarity === "number"
      ? Math.max(-1, Math.min(1, result.similarity))
      : null;

  return {
    matched: result.matched,
    cardId: result.matched ? card.id : null,
    similarity,
    confidence: similarity,
    threshold:
      typeof result.threshold === "number" ? result.threshold : null,
    model: MODEL_NAME,
    engine: "insightface",
    biometric: true,
  };
}
