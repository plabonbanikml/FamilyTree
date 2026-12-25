import { protectedJson, readJson } from "@/lib/protectedApi";
import { getCurrentUserId } from "@/features/auth/server/currentUser";
import {
  VAULT_UNLOCK_COOKIE,
  readCookieValue,
  verifyVaultUnlockToken,
} from "@/lib/vaultCrypto";
import { getPrisma } from "@/lib/prisma";
import {
  createOwnerVault,
  deleteOwnerVault,
  getOwnerVault,
  updateOwnerVault,
} from "@/features/death-vault/server";

export async function GET(request) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  try {
    const db = getPrisma();
    const meta = await db.deathVault.findUnique({
      where: { ownerUserId: userId },
      select: { id: true, pinHash: true },
    });
    const cookieToken = readCookieValue(request, VAULT_UNLOCK_COOKIE);
    const unlocked = Boolean(
      meta && (!meta.pinHash || verifyVaultUnlockToken(cookieToken, userId, meta.id))
    );
    const result = await getOwnerVault(userId, { unlocked });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Death Vault GET error:", error);
    return Response.json({ error: "serverError" }, { status: 500 });
  }
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 8_000);
    return createOwnerVault(userId, body);
  });
}

export async function PATCH(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 8_000);
    return updateOwnerVault(userId, body);
  });
}

export async function DELETE(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 4_000).catch(() => ({}));
    return deleteOwnerVault(userId, body);
  });
}
