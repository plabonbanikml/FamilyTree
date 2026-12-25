import { protectedJson, readJson } from "@/lib/protectedApi";
import { respondToBeneficiaryAssignment } from "@/features/death-vault/server";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { vaultId } = await context.params;
    const body = await readJson(request, 2_000);
    return respondToBeneficiaryAssignment(userId, vaultId, body.status);
  });
}
