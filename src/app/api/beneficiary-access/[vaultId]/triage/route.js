import { protectedJson, readJson } from "@/lib/protectedApi";
import { updateBeneficiaryTriage } from "@/features/death-vault/server";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { vaultId } = await context.params;
    const body = await readJson(request, 4_000);
    return updateBeneficiaryTriage(userId, vaultId, body.completedSteps);
  });
}
