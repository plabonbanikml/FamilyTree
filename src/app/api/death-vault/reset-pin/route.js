import { protectedJson, readJson } from "@/lib/protectedApi";
import { resetOwnerVaultPin } from "@/features/death-vault/server";

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 4_000);
    return resetOwnerVaultPin(userId, {
      accessKey: body.accessKey,
      newPin: body.newPin,
    });
  });
}
