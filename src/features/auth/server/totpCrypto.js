import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

export const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;
export const TOTP_WINDOW = 1;
export const RECOVERY_CODE_COUNT = 10;

function getAuthSecret() {
  const secret = process.env.BETTER_AUTH_SECRET || "";
  if (secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 characters.");
  }
  return secret;
}

function getTotpEncryptionKey() {
  return createHash("sha256")
    .update(`familytree:totp:${getAuthSecret()}`)
    .digest();
}

export function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(input) {
  const clean = String(input || "")
    .toUpperCase()
    .replace(/=+$/g, "")
    .replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateTotpSecret() {
  return base32Encode(randomBytes(20));
}

export function computeTotpCode(secretBase32, counter) {
  const key = base32Decode(secretBase32);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter), 0);
  const digest = createHmac("sha1", key).update(msg).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
}

export function verifyTotpToken(
  secretBase32,
  token,
  { nowMs = Date.now(), lastUsedStep = null } = {}
) {
  const clean = String(token || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) return { valid: false, step: null };
  const currentStep = Math.floor(nowMs / 1000 / TOTP_PERIOD_SECONDS);
  const providedBuf = Buffer.from(clean, "utf8");
  for (let delta = -TOTP_WINDOW; delta <= TOTP_WINDOW; delta += 1) {
    const step = currentStep + delta;
    if (step < 0) continue;
    if (lastUsedStep !== null && step <= lastUsedStep) continue;
    const expected = computeTotpCode(secretBase32, step);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (
      providedBuf.length === expectedBuf.length &&
      timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return { valid: true, step };
    }
  }
  return { valid: false, step: null };
}

export function encryptTotpSecret(secretBase32) {
  const key = getTotpEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(secretBase32, "utf8"),
    cipher.final(),
  ]);
  return {
    secretCiphertext: ciphertext.toString("base64"),
    secretIv: iv.toString("hex"),
    secretAuthTag: cipher.getAuthTag().toString("hex"),
  };
}

export function decryptTotpSecret({
  secretCiphertext,
  secretIv,
  secretAuthTag,
}) {
  const key = getTotpEncryptionKey();
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(secretIv, "hex")
  );
  decipher.setAuthTag(Buffer.from(secretAuthTag, "hex"));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(secretCiphertext, "base64")),
    decipher.final(),
  ]);
  return plain.toString("utf8");
}

export function normalizeRecoveryCode(raw) {
  return String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function generatePlainRecoveryCodes(count = RECOVERY_CODE_COUNT) {
  const codes = [];
  for (let i = 0; i < count; i += 1) {
    const bytes = randomBytes(12);
    const chars = Array.from(
      bytes,
      (b) => RECOVERY_ALPHABET[b % RECOVERY_ALPHABET.length]
    );
    codes.push(
      `${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}-${chars.slice(8, 12).join("")}`
    );
  }
  return codes;
}

export function hashRecoveryCode(userId, rawCode) {
  const normalized = normalizeRecoveryCode(rawCode);
  return createHmac("sha256", getAuthSecret())
    .update(`${userId}:${normalized}`)
    .digest("hex");
}

export function buildOtpauthUri({ email, secret }) {
  const label = encodeURIComponent(`FamilyTree:${email}`);
  const issuer = encodeURIComponent("FamilyTree");
  return `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_PERIOD_SECONDS}`;
}
