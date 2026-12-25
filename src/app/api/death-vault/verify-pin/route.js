import { readJson } from "@/lib/protectedApi";
import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { HttpError } from "@/lib/httpError";
import {
  buildVaultUnlockCookieHeader,
  signVaultUnlockToken,
} from "@/lib/vaultCrypto";
import { verifyOwnerVaultPin } from "@/features/death-vault/server";

export async function POST(request) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  try {
    const body = await readJson(request, 2_000);
    const result = await verifyOwnerVaultPin(userId, body.pin);
    const token = signVaultUnlockToken(userId, result.vaultId);
    return Response.json(
      { unlocked: true },
      {
        headers: {
          "Cache-Control": "no-store",
          "Set-Cookie": buildVaultUnlockCookieHeader(token),
        },
      }
    );
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "serverError" }, { status: 500 });
  }
}
