import "server-only";
import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { getPrisma } from "@/lib/prisma";
import { cleanupPrivateVaultFiles, queuePrivateVaultFiles } from "@/features/death-vault/server/attachments";
import { cleanupMemorialMediaFiles, queueMemorialMediaFiles } from "@/features/memorial/server/media";
import { cleanupBridgePhotoFiles } from "@/features/emergency-bridge/server/localPhotoId";

const pendingAccountMedia = new Map();

const trustedProxies = process.env.AUTH_TRUSTED_PROXY_IPS?.split(",")
  .map((value) => value.trim())
  .filter(Boolean);
const development = process.env.NODE_ENV === "development";

export const auth = betterAuth({
  database: prismaAdapter(getPrisma(), { provider: "mysql" }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  user: {
    modelName: "User",
    fields: { name: "displayName" },
    additionalFields: {
      dateOfBirth: { type: "date", required: true, returned: false },
    },
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        pendingAccountMedia.delete(user.id);
        const db = getPrisma();
        const owned = await db.familySpace.count({ where: { ownerId: user.id } });
        if (owned > 0) {
          throw new APIError("BAD_REQUEST", {
            code: "OWNERSHIP_REQUIRED",
            message: "Transfer family ownership before deleting this account.",
          });
        }
        const [vault, memorial, bridgeCards] = await Promise.all([
          db.deathVault.findUnique({
            where: { ownerUserId: user.id },
            include: {
              items: {
                include: { attachments: { select: { storageKey: true } } },
              },
              releaseCase: { select: { evidenceStorageKey: true } },
            },
          }),
          db.memorialProfile.findUnique({
            where: { ownerUserId: user.id },
            include: { entries: { include: { media: { select: { storageKey: true } } } } },
          }),
          db.emergencyBridgeCard.findMany({
            where: {
              ownerUserId: user.id,
              photoReferenceStorageKey: { not: null },
            },
            select: { photoReferenceStorageKey: true },
          }),
        ]);
        const storageKeys = [
          ...(vault?.items || []).flatMap((item) =>
            (item.attachments || []).map((attachment) => attachment.storageKey)
          ),
          ...(vault?.releaseCase?.evidenceStorageKey
            ? [vault.releaseCase.evidenceStorageKey]
            : []),
        ];
        const memorialKeys = (memorial?.entries || []).flatMap((entry) =>
          (entry.media || []).map((media) => media.storageKey)
        );
        const bridgePhotoKeys = bridgeCards
          .map((card) => card.photoReferenceStorageKey)
          .filter(Boolean);
        await queuePrivateVaultFiles(storageKeys);
        await queueMemorialMediaFiles(memorialKeys);
        pendingAccountMedia.set(user.id, { storageKeys, memorialKeys, bridgePhotoKeys });
      },
      afterDelete: async (user) => {
        const media = pendingAccountMedia.get(user.id);
        pendingAccountMedia.delete(user.id);
        if (!media) return;
        await Promise.all([
          cleanupPrivateVaultFiles(media.storageKeys),
          cleanupMemorialMediaFiles(media.memorialKeys),
          cleanupBridgePhotoFiles(media.bridgePhotoKeys),
        ]);
      },
    },
  },
  session: { modelName: "AuthSession" },
  account: { modelName: "AuthAccount" },
  verification: { modelName: "AuthVerification" },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const birth = user.dateOfBirth ? new Date(user.dateOfBirth) : null;
          const todayDate = new Date().toISOString().slice(0, 10);
          if (
            !user.name?.trim() ||
            user.name.length > 120 ||
            !birth ||
            Number.isNaN(birth.getTime()) ||
            birth.toISOString().slice(0, 10) > todayDate
          ) {
            throw new APIError("BAD_REQUEST", { message: "invalidInput" });
          }
          return { data: user };
        },
      },
    },
  },
  rateLimit: {
    enabled: !development,
    storage: "database",
    modelName: "AuthRateLimit",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 3600, max: 3 },
    },
  },
  advanced: {
    database: { generateId: () => randomUUID() },
    ipAddress: trustedProxies?.length
      ? { trustedProxies }
      : { ipAddressHeaders: [] },
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    // Self-hosted mode: no external SMTP provider is required.
    // Users protect accounts locally with optional TOTP + single-use recovery codes.
    requireEmailVerification: false,
    disableSignUp: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
  },
});
