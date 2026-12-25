import { protectedJson, readJson } from "@/lib/protectedApi";
import { deleteVaultItem, updateVaultItem } from "@/features/death-vault/server";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { itemId } = await context.params;
    const body = await readJson(request, 64_000);
    const item = await updateVaultItem(userId, itemId, body);
    return { item };
  });
}

export async function DELETE(_request, context) {
  return protectedJson(async (userId) => {
    const { itemId } = await context.params;
    return deleteVaultItem(userId, itemId);
  });
}
