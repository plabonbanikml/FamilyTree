import { protectedJson, readJson } from "@/lib/protectedApi";
import { disputeOrResetVault } from "@/features/death-vault/server";

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 4_000).catch(() => ({}));
    return disputeOrResetVault(userId, {
      action: body.action === "clear" ? "clear" : "freeze",
      reason: body.reason || "",
    });
  });
}
