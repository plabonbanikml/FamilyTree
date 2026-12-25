import { protectedJson, readJson } from "@/lib/protectedApi";
import { replaceVaultRoles } from "@/features/death-vault/server";

export async function PUT(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 12_000);
    return replaceVaultRoles(userId, {
      beneficiaryIds: Array.isArray(body.beneficiaryIds) ? body.beneficiaryIds : [],
      verifierIds: Array.isArray(body.verifierIds) ? body.verifierIds : [],
    });
  });
}
