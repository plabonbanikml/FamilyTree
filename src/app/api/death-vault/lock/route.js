import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { buildVaultLockCookieHeader } from "@/lib/vaultCrypto";

export async function POST() {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  return Response.json(
    { locked: true },
    {
      headers: {
        "Cache-Control": "no-store",
        "Set-Cookie": buildVaultLockCookieHeader(),
      },
    }
  );
}
