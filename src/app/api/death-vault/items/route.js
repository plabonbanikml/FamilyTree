import { protectedJson, readJson } from "@/lib/protectedApi";
import { createVaultItem } from "@/features/death-vault/server";

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 64_000);
    const item = await createVaultItem(userId, body);
    return { item };
  });
}
