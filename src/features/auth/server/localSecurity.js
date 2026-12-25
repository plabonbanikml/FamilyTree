import "server-only";
import { timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import {
  base32Encode,
  base32Decode,
  generateTotpSecret,
  computeTotpCode,
  verifyTotpToken,
  encryptTotpSecret,
  decryptTotpSecret,
  normalizeRecoveryCode,
  generatePlainRecoveryCodes,
  hashRecoveryCode,
  buildOtpauthUri,
} from "@/features/auth/server/totpCrypto";

export {
  base32Encode,
  base32Decode,
  generateTotpSecret,
  computeTotpCode,
  verifyTotpToken,
  encryptTotpSecret,
  decryptTotpSecret,
  normalizeRecoveryCode,
  generatePlainRecoveryCodes,
  hashRecoveryCode,
};

const RESET_WINDOW_MS = 15 * 60 * 1000;
const RESET_MAX_ATTEMPTS = 5;

export async function getLocalSecurityStatus(userId) {
  const db = getPrisma();
  const [totp, recoveryCodesRemaining] = await Promise.all([
    db.userTotp.findUnique({
      where: { userId },
      select: { enabled: true, verifiedAt: true },
    }),
    db.userRecoveryCode.count({
      where: { userId, usedAt: null },
    }),
  ]);
  return {
    totpEnabled: Boolean(totp?.enabled),
    totpVerifiedAt: totp?.verifiedAt ? totp.verifiedAt.toISOString() : null,
    recoveryCodesRemaining,
  };
}

export async function startTotpEnrollment(userId, email) {
  const db = getPrisma();
  const secret = generateTotpSecret();
  const enc = encryptTotpSecret(secret);
  await db.userTotp.upsert({
    where: { userId },
    create: {
      userId,
      ...enc,
      enabled: false,
      lastUsedStep: null,
      verifiedAt: null,
    },
    update: {
      ...enc,
      enabled: false,
      lastUsedStep: null,
      verifiedAt: null,
    },
  });
  const otpauthUrl = buildOtpauthUri({ email, secret });
  const qrSvg = await QRCode.toString(otpauthUrl, {
    type: "svg",
    margin: 1,
    width: 192,
    errorCorrectionLevel: "M",
  });
  return { secret, otpauthUrl, qrSvg };
}

export async function generateRecoveryCodes(userId, { onlyIfEmpty = false } = {}) {
  const db = getPrisma();
  return db.$transaction(async (tx) => {
    if (onlyIfEmpty) {
      const existingCount = await tx.userRecoveryCode.count({
        where: { userId, usedAt: null },
      });
      if (existingCount > 0) {
        return { generated: false, codes: [], recoveryCodesRemaining: existingCount };
      }
    }
    const plainCodes = generatePlainRecoveryCodes();
    await tx.userRecoveryCode.deleteMany({ where: { userId } });
    await tx.userRecoveryCode.createMany({
      data: plainCodes.map((code) => ({
        userId,
        codeHash: hashRecoveryCode(userId, code),
      })),
    });
    return {
      generated: true,
      codes: plainCodes,
      recoveryCodesRemaining: plainCodes.length,
    };
  });
}

export async function confirmTotpEnrollment(userId, code) {
  const db = getPrisma();
  return db.$transaction(
    async (tx) => {
      const row = await tx.userTotp.findUnique({ where: { userId } });
      if (!row) throw new HttpError("totpNotStarted", 400);
      const secret = decryptTotpSecret(row);
      const result = verifyTotpToken(secret, code, {
        lastUsedStep: row.lastUsedStep,
      });
      if (!result.valid) {
        throw new HttpError("invalidTotpCode", 400);
      }
      const now = new Date();
      await tx.userTotp.update({
        where: { userId },
        data: {
          enabled: true,
          verifiedAt: now,
          lastUsedStep: result.step,
        },
      });
      const existingUnused = await tx.userRecoveryCode.count({
        where: { userId, usedAt: null },
      });
      let codes = [];
      if (existingUnused === 0) {
        codes = generatePlainRecoveryCodes();
        await tx.userRecoveryCode.deleteMany({ where: { userId } });
        await tx.userRecoveryCode.createMany({
          data: codes.map((c) => ({
            userId,
            codeHash: hashRecoveryCode(userId, c),
          })),
        });
      }
      return {
        totpEnabled: true,
        totpVerifiedAt: now.toISOString(),
        recoveryCodes: codes,
        recoveryCodesRemaining: codes.length || existingUnused,
      };
    },
    { isolationLevel: "Serializable" }
  );
}

async function consumeRecoveryCodeTx(tx, userId, rawCode) {
  const normalized = normalizeRecoveryCode(rawCode);
  if (normalized.length < 8) return false;
  const targetHash = hashRecoveryCode(userId, normalized);
  const candidates = await tx.userRecoveryCode.findMany({
    where: { userId, usedAt: null },
    select: { id: true, codeHash: true },
  });
  const targetBuf = Buffer.from(targetHash, "hex");
  for (const cand of candidates) {
    const candBuf = Buffer.from(cand.codeHash, "hex");
    if (
      candBuf.length === targetBuf.length &&
      timingSafeEqual(candBuf, targetBuf)
    ) {
      const updated = await tx.userRecoveryCode.updateMany({
        where: { id: cand.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      return updated.count === 1;
    }
  }
  return false;
}

export async function verifySecondFactor(
  userId,
  { totpCode = "", recoveryCode = "" } = {}
) {
  const db = getPrisma();
  return db.$transaction(
    async (tx) => {
      if (String(totpCode || "").trim()) {
        const row = await tx.userTotp.findUnique({ where: { userId } });
        if (!row || !row.enabled) return { valid: false, method: null };
        const secret = decryptTotpSecret(row);
        const check = verifyTotpToken(secret, totpCode, {
          lastUsedStep: row.lastUsedStep,
        });
        if (!check.valid) return { valid: false, method: null };
        await tx.userTotp.update({
          where: { userId },
          data: { lastUsedStep: check.step },
        });
        return { valid: true, method: "totp" };
      }
      if (String(recoveryCode || "").trim()) {
        const ok = await consumeRecoveryCodeTx(tx, userId, recoveryCode);
        return ok ? { valid: true, method: "recovery" } : { valid: false, method: null };
      }
      return { valid: false, method: null };
    },
    { isolationLevel: "Serializable" }
  );
}

export async function verifyCredentialPassword(userId, plainPassword) {
  if (typeof plainPassword !== "string" || !plainPassword) return false;
  const db = getPrisma();
  const account = await db.authAccount.findFirst({
    where: { userId, providerId: "credential" },
    select: { password: true },
  });
  if (!account?.password) return false;
  return verifyPassword({ hash: account.password, password: plainPassword });
}

export async function disableTotp(userId, { password, totpCode, recoveryCode }) {
  const passOk = await verifyCredentialPassword(userId, password);
  if (!passOk) throw new HttpError("invalidPassword", 403);
  const factor = await verifySecondFactor(userId, { totpCode, recoveryCode });
  if (!factor.valid) throw new HttpError("invalidSecondFactor", 403);
  await getPrisma().userTotp.deleteMany({ where: { userId } });
  return { totpEnabled: false };
}

export async function checkLocalResetRateLimit(db, normalizedEmail) {
  const key = `local-reset:${normalizedEmail}`;
  const nowMs = Date.now();
  const existing = await db.authRateLimit.findUnique({ where: { key } });
  if (existing && nowMs - Number(existing.lastRequest) < RESET_WINDOW_MS) {
    if (existing.count >= RESET_MAX_ATTEMPTS) {
      throw new HttpError("rateLimited", 429);
    }
    await db.authRateLimit.update({
      where: { key },
      data: { count: existing.count + 1, lastRequest: BigInt(nowMs) },
    });
    return;
  }
  await db.authRateLimit.upsert({
    where: { key },
    create: {
      key,
      count: 1,
      lastRequest: BigInt(nowMs),
    },
    update: {
      count: 1,
      lastRequest: BigInt(nowMs),
    },
  });
}

export async function resetPasswordWithLocalFactor({
  email,
  recoveryCode = "",
  totpCode = "",
  newPassword = "",
}) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (
    !normalizedEmail ||
    !normalizedEmail.includes("@") ||
    typeof newPassword !== "string" ||
    newPassword.length < 8 ||
    newPassword.length > 128 ||
    (!String(recoveryCode || "").trim() && !String(totpCode || "").trim())
  ) {
    throw new HttpError("invalidInput", 400);
  }

  const db = getPrisma();
  await checkLocalResetRateLimit(db, normalizedEmail);

  const user = await db.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (!user) {
    throw new HttpError("invalidRecoveryCredentials", 400);
  }

  const factor = await verifySecondFactor(user.id, { totpCode, recoveryCode });
  if (!factor.valid) {
    throw new HttpError("invalidRecoveryCredentials", 400);
  }

  const nextHash = await hashPassword(newPassword);
  await db.$transaction(async (tx) => {
    const account = await tx.authAccount.findFirst({
      where: { userId: user.id, providerId: "credential" },
      select: { id: true },
    });
    if (!account) {
      throw new HttpError("invalidRecoveryCredentials", 400);
    }
    await tx.authAccount.update({
      where: { id: account.id },
      data: { password: nextHash },
    });
    await tx.authSession.deleteMany({ where: { userId: user.id } });
  });

  return { ok: true, method: factor.method };
}
