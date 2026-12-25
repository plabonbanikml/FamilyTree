import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const ACCESS_KEY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const UNLOCK_TTL_SECONDS = 15 * 60;

export const VAULT_UNLOCK_COOKIE = "vault_unlocked";
export const MAX_VAULT_FILE_BYTES = 8 * 1024 * 1024;

function getEncryptionKey() {
  const raw = process.env.VAULT_ENCRYPTION_KEY || "";
  if (!/^[0-9a-fA-F]{64}$/.test(raw)) {
    throw new Error(
      "VAULT_ENCRYPTION_KEY must be a valid 64-character hex string (32 bytes)."
    );
  }
  return Buffer.from(raw, "hex");
}

function getUnlockSecret() {
  const raw =
    process.env.BETTER_AUTH_SECRET || process.env.INVITATION_CODE_SECRET || "";
  if (raw.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 characters.");
  }
  return raw;
}

export function encryptVaultNote(plaintext) {
  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const text = typeof plaintext === "string" ? plaintext : "";
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    noteCiphertext: encrypted.toString("base64"),
    noteIv: iv.toString("hex"),
    noteAuthTag: authTag.toString("hex"),
    keyVersion: 1,
  };
}

export function decryptVaultNote({ noteCiphertext, noteIv, noteAuthTag }) {
  if (!noteCiphertext || !noteIv || !noteAuthTag) return "";
  const key = getEncryptionKey();
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(noteIv, "hex")
  );
  decipher.setAuthTag(Buffer.from(noteAuthTag, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(noteCiphertext, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function hashSecretPin(pin) {
  const clean = String(pin || "").trim();
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(clean, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifySecretPin(pin, storedHash) {
  if (!storedHash || typeof storedHash !== "string") return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  const derived = scryptSync(String(pin || "").trim(), salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function generateVaultAccessKey() {
  const bytes = randomBytes(12);
  const pick = (b) => ACCESS_KEY_ALPHABET[b % ACCESS_KEY_ALPHABET.length];
  const g1 = Array.from(bytes.subarray(0, 4), pick).join("");
  const g2 = Array.from(bytes.subarray(4, 8), pick).join("");
  const g3 = Array.from(bytes.subarray(8, 12), pick).join("");
  return `FT-VAULT-${g1}-${g2}-${g3}`;
}

export function hashAccessKey(rawKey) {
  const normalized = String(rawKey || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  return createHash("sha256").update(normalized).digest("hex");
}

export function maskVaultAccessKey(rawKey) {
  const clean = String(rawKey || "").trim().toUpperCase();
  const tail = clean.slice(-4);
  return tail ? `••••-${tail}` : "••••";
}

export function verifyAccessKey(rawKey, storedHash) {
  if (!storedHash || !rawKey) return false;
  const actual = Buffer.from(hashAccessKey(rawKey), "hex");
  const expected = Buffer.from(storedHash, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function signVaultUnlockToken(userId, vaultId) {
  const expiresAt = Math.floor(Date.now() / 1000) + UNLOCK_TTL_SECONDS;
  const payload = `${userId}.${vaultId}.${expiresAt}`;
  const sig = createHmac("sha256", getUnlockSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyVaultUnlockToken(token, userId, vaultId) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 4) return false;
  const [tokUser, tokVault, tokExpStr, tokSig] = parts;
  if (tokUser !== userId || tokVault !== vaultId) return false;
  const exp = Number(tokExpStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const payload = `${tokUser}.${tokVault}.${tokExpStr}`;
  const expected = createHmac("sha256", getUnlockSecret())
    .update(payload)
    .digest("hex");
  const actualBuf = Buffer.from(tokSig, "hex");
  const expectedBuf = Buffer.from(expected, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

export function buildVaultUnlockCookieHeader(token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${VAULT_UNLOCK_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${UNLOCK_TTL_SECONDS}${secure}`;
}

export function buildVaultLockCookieHeader() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${VAULT_UNLOCK_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

export function readCookieValue(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export function detectAllowedFileMime(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // PDF: %PDF
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { mime: "application/pdf", ext: "pdf" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  return null;
}
