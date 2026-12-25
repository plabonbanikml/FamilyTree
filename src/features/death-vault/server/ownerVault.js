import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { generateVaultAccessKey, hashAccessKey, hashSecretPin, maskVaultAccessKey, verifyAccessKey, verifySecretPin } from "@/lib/vaultCrypto";
import { serializeVault } from "@/features/death-vault/server/serialize";
import { removePrivateVaultFile, queuePrivateVaultFiles } from "@/features/death-vault/server/attachments";
import { isActiveSpaceMember, syncVaultProtocolState } from "@/features/death-vault/server/protocol";
import { assertEditableVault } from "@/features/death-vault/server/vaultPolicy";

const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCKOUT_MS = 15 * 60 * 1000;

export async function getOwnerVault(userId, { unlocked = false } = {}) {
  const db = getPrisma();
  const existing = await db.deathVault.findUnique({
    where: { ownerUserId: userId },
    select: { id: true },
  });
  if (!existing) return { vaultCreated: false, vault: null };

  await syncVaultProtocolState(db, existing.id);

  const vault = await db.deathVault.findUnique({
    where: { id: existing.id },
    include: {
      space: { select: { id: true, name: true } },
      roles: { include: { user: { select: { id: true, displayName: true } } } },
      items: {
        orderBy: { updatedAt: "desc" },
        include: { recipients: true, attachments: true, manualVotes: true },
      },
      releaseCase: { include: { votes: true } },
      auditLogs: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { actor: { select: { id: true, displayName: true } } },
      },
    },
  });
  if (!vault) return { vaultCreated: false, vault: null };

  const activeMember = await isActiveSpaceMember(db, vault.spaceId, userId);
  const canReadNotes = !vault.pinHash || unlocked;
  return {
    vaultCreated: true,
    vault: serializeVault(vault, {
      unlocked: canReadNotes,
      spaceAccessLost: !activeMember,
    }),
  };
}

export async function createOwnerVault(userId, input) {
  const db = getPrisma();
  const existing = await db.deathVault.findUnique({
    where: { ownerUserId: userId },
    select: { id: true },
  });
  if (existing) throw new HttpError("vaultAlreadyExists", 409);

  const spaceId = String(input.spaceId || "").trim();
  const title = String(input.title || "").trim().slice(0, 140);
  if (!spaceId || !title) throw new HttpError("invalidInput", 400);
  if (!(await isActiveSpaceMember(db, spaceId, userId))) {
    throw new HttpError("forbidden", 403);
  }

  const pinRaw = input.pin ? String(input.pin).trim() : "";
  if (pinRaw && !/^\d{4,6}$/.test(pinRaw)) {
    throw new HttpError("invalidPinFormat", 400);
  }

  const rawAccessKey = generateVaultAccessKey();
  const vault = await db.deathVault.create({
    data: {
      ownerUserId: userId,
      spaceId,
      title,
      pinHash: pinRaw ? hashSecretPin(pinRaw) : null,
      accessKeyHash: hashAccessKey(rawAccessKey),
      accessKeyHint: maskVaultAccessKey(rawAccessKey),
      requireAccessKey: Boolean(input.requireAccessKey),
      heartbeatDays: [30, 60, 90, 180].includes(Number(input.heartbeatDays))
        ? Number(input.heartbeatDays)
        : 90,
      coolingDays: [7, 14, 30].includes(Number(input.coolingDays))
        ? Number(input.coolingDays)
        : 7,
      releaseCase: { create: { status: "ACTIVE" } },
      auditLogs: {
        create: { actorUserId: userId, actionKey: "audit.vaultCreated" },
      },
    },
    include: {
      space: { select: { id: true, name: true } },
      roles: { include: { user: { select: { id: true, displayName: true } } } },
      items: { include: { recipients: true, attachments: true, manualVotes: true } },
      releaseCase: { include: { votes: true } },
      auditLogs: { include: { actor: { select: { id: true, displayName: true } } } },
    },
  });

  return { vault: serializeVault(vault, { unlocked: true }), accessKey: rawAccessKey };
}

export async function updateOwnerVault(userId, input) {
  const db = getPrisma();
  const vault = await db.deathVault.findUnique({
    where: { ownerUserId: userId },
    include: { releaseCase: true },
  });
  if (!vault) throw new HttpError("notFound", 404);

  if (input.action === "heartbeat") {
    const updated = await db.deathVault.update({
      where: { id: vault.id },
      data: {
        lastCheckInAt: new Date(),
        heartbeatAlertSentAt: null,
        auditLogs: {
          create: { actorUserId: userId, actionKey: "audit.heartbeatOk" },
        },
      },
    });
    return { ok: true, lastCheckInAt: updated.lastCheckInAt.toISOString() };
  }

  if (input.action === "rotateAccessKey") {
    const freshKey = generateVaultAccessKey();
    await db.deathVault.update({
      where: { id: vault.id },
      data: {
        accessKeyHash: hashAccessKey(freshKey),
        accessKeyHint: maskVaultAccessKey(freshKey),
        roles: { updateMany: { where: {}, data: { accessKeyVerifiedAt: null } } },
        auditLogs: {
          create: { actorUserId: userId, actionKey: "audit.accessKeyRotated" },
        },
      },
    });
    return { ok: true, accessKey: freshKey, accessKeyHint: maskVaultAccessKey(freshKey) };
  }

  assertEditableVault(vault);

  const data = { revision: { increment: 1 } };
  if (typeof input.title === "string" && input.title.trim()) {
    data.title = input.title.trim().slice(0, 140);
  }
  if ([30, 60, 90, 180].includes(Number(input.heartbeatDays))) {
    data.heartbeatDays = Number(input.heartbeatDays);
  }
  if ([7, 14, 30].includes(Number(input.coolingDays))) {
    data.coolingDays = Number(input.coolingDays);
  }
  if (input.requireAccessKey !== undefined) {
    data.requireAccessKey = Boolean(input.requireAccessKey);
  }
  if (input.pin !== undefined) {
    const cleanPin = String(input.pin || "").trim();
    if (cleanPin && !/^\d{4,6}$/.test(cleanPin)) {
      throw new HttpError("invalidPinFormat", 400);
    }
    data.pinHash = cleanPin ? hashSecretPin(cleanPin) : null;
    data.pinFailedAttempts = 0;
    data.pinLockedUntil = null;
  }

  if (typeof input.spaceId === "string" && input.spaceId && input.spaceId !== vault.spaceId) {
    if ((vault.releaseCase?.status || "ACTIVE") !== "ACTIVE") {
      throw new HttpError("invalidTransition", 409);
    }
    if (!(await isActiveSpaceMember(db, input.spaceId, userId))) {
      throw new HttpError("forbidden", 403);
    }
    data.spaceId = input.spaceId;
    await db.$transaction([
      db.vaultItemRecipient.deleteMany({
        where: { item: { vaultId: vault.id } },
      }),
      db.vaultRoleAssignment.deleteMany({ where: { vaultId: vault.id } }),
      db.deathVault.update({ where: { id: vault.id }, data }),
    ]);
    return { ok: true, spaceSwitched: true };
  }

  await db.deathVault.update({ where: { id: vault.id }, data });
  return { ok: true };
}

export async function deleteOwnerVault(userId, { pin = "", accessKey = "" } = {}) {
  const db = getPrisma();
  const vault = await db.deathVault.findUnique({
    where: { ownerUserId: userId },
    include: {
      releaseCase: true,
      items: { include: { attachments: { select: { storageKey: true } } } },
    },
  });
  if (!vault) throw new HttpError("notFound", 404);
  if ((vault.releaseCase?.status || "ACTIVE") !== "ACTIVE") {
    throw new HttpError("deleteOnlyActive", 409);
  }

  if (vault.pinHash) {
    const pinOk = pin && verifySecretPin(pin, vault.pinHash);
    const keyOk = accessKey && verifyAccessKey(accessKey, vault.accessKeyHash);
    if (!pinOk && !keyOk) {
      throw new HttpError("verificationRequired", 403);
    }
  }

  const keysToRemove = [
    ...vault.items.flatMap((i) => i.attachments.map((a) => a.storageKey)),
    ...(vault.releaseCase?.evidenceStorageKey
      ? [vault.releaseCase.evidenceStorageKey]
      : []),
  ];

  await queuePrivateVaultFiles(keysToRemove);
  await db.deathVault.delete({ where: { id: vault.id } });
  await Promise.all(keysToRemove.map(removePrivateVaultFile));
  return { deleted: true };
}

export async function verifyOwnerVaultPin(userId, pin) {
  const db = getPrisma();
  const vault = await db.deathVault.findUnique({
    where: { ownerUserId: userId },
    select: {
      id: true,
      pinHash: true,
      pinFailedAttempts: true,
      pinLockedUntil: true,
    },
  });
  if (!vault) throw new HttpError("notFound", 404);
  if (!vault.pinHash) return { vaultId: vault.id, unlocked: true };

  if (vault.pinLockedUntil && vault.pinLockedUntil > new Date()) {
    throw new HttpError("pinLockedOut", 429);
  }

  if (!verifySecretPin(pin, vault.pinHash)) {
    const nextAttempts = vault.pinFailedAttempts + 1;
    await db.deathVault.update({
      where: { id: vault.id },
      data: {
        pinFailedAttempts: nextAttempts,
        pinLockedUntil:
          nextAttempts >= MAX_PIN_ATTEMPTS
            ? new Date(Date.now() + PIN_LOCKOUT_MS)
            : null,
      },
    });
    throw new HttpError("invalidPin", 403);
  }

  await db.deathVault.update({
    where: { id: vault.id },
    data: { pinFailedAttempts: 0, pinLockedUntil: null },
  });
  return { vaultId: vault.id, unlocked: true };
}

export async function resetOwnerVaultPin(userId, { accessKey, newPin }) {
  const db = getPrisma();
  const vault = await db.deathVault.findUnique({
    where: { ownerUserId: userId },
    select: { id: true, accessKeyHash: true },
  });
  if (!vault) throw new HttpError("notFound", 404);
  const cleanPin = String(newPin || "").trim();
  if (cleanPin && !/^\d{4,6}$/.test(cleanPin)) {
    throw new HttpError("invalidPinFormat", 400);
  }
  if (!verifyAccessKey(accessKey, vault.accessKeyHash)) {
    throw new HttpError("invalidAccessKey", 403);
  }
  await db.deathVault.update({
    where: { id: vault.id },
    data: {
      pinHash: cleanPin ? hashSecretPin(cleanPin) : null,
      pinFailedAttempts: 0,
      pinLockedUntil: null,
      auditLogs: {
        create: { actorUserId: userId, actionKey: "audit.pinUpdated" },
      },
    },
  });
  return { ok: true };
}
