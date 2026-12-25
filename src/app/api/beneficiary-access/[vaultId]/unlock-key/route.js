import { protectedJson, readJson } from "@/lib/protectedApi";
import { verifyBeneficiaryAccessKey } from "@/features/death-vault/server";

export async function POST(request, context) {
  return protectedJson(async (userId) => {
    const { vaultId } = await context.params;
    const body = await readJson(request, 2_000);
    return verifyBeneficiaryAccessKey(userId, vaultId, body.accessKey);
  });
}
