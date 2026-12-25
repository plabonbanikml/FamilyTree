import { protectedJson, readJson } from "@/lib/protectedApi";
import { voteOnVaultReport } from "@/features/death-vault/server";

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 4_000);
    return voteOnVaultReport(userId, {
      vaultId: String(body.vaultId || "").trim(),
      decision: String(body.decision || "").toUpperCase(),
      note: body.note || null,
    });
  });
}
