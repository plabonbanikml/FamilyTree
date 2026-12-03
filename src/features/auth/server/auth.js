import "server-only";
import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { emailOTP } from "better-auth/plugins";
import { getPrisma } from "@/lib/prisma";
import { emailDeliveryConfigured, sendAuthCode } from "./mail";

const trustedProxies = process.env.AUTH_TRUSTED_PROXY_IPS?.split(",").map((value) => value.trim()).filter(Boolean);
const development = process.env.NODE_ENV === "development";

export const auth = betterAuth({
  database: prismaAdapter(getPrisma(), { provider: "mysql" }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  user: {
    modelName: "User",
    fields: { name: "displayName" },
    additionalFields: { dateOfBirth: { type: "date", required: true, returned: false } },
    deleteUser: { enabled: true, beforeDelete: async (user) => {
      const owned = await getPrisma().familySpace.count({ where: { ownerId: user.id } });
      if (owned > 0) throw new APIError("BAD_REQUEST", { code: "OWNERSHIP_REQUIRED", message: "Transfer family ownership before deleting this account." });
    } },
  },
  session: { modelName: "AuthSession" },
  account: { modelName: "AuthAccount" },
  verification: { modelName: "AuthVerification" },
  databaseHooks: { user: { create: { before: async (user) => {
    const birth = user.dateOfBirth ? new Date(user.dateOfBirth) : null;
    const todayDate = new Date().toISOString().slice(0, 10);
    if (!user.name?.trim() || user.name.length > 120 || !birth || Number.isNaN(birth.getTime()) || birth.toISOString().slice(0, 10) > todayDate) {
      throw new APIError("BAD_REQUEST", { message: "invalidInput" });
    }
    return { data: user };
  } } } },
  rateLimit: {
    enabled: !development,
    storage: "database",
    modelName: "AuthRateLimit",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 3600, max: 3 },
      "/email-otp/*": { window: 60, max: 5 },
    },
  },
  advanced: {
    database: { generateId: () => randomUUID() },
    ipAddress: trustedProxies?.length ? { trustedProxies } : { ipAddressHeaders: [] },
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    requireEmailVerification: true,
    disableSignUp: !development && !emailDeliveryConfigured(),
    minPasswordLength: 8,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
  },
  plugins: [emailOTP({
    overrideDefaultEmailVerification: true,
    sendVerificationOnSignUp: true,
    disableSignUp: true,
    storeOTP: "hashed",
    allowedAttempts: 5,
    expiresIn: 300,
    // Temporary development flow: no email is sent; use 123456 on the verification screen.
    // Production keeps generated codes and requires configured email delivery.
    ...(development ? { generateOTP: () => "123456" } : {}),
    sendVerificationOTP: development ? async () => {} : sendAuthCode,
  })],
});
