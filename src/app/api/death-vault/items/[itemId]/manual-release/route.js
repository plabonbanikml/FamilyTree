import { protectedJson } from "@/lib/protectedApi";
import { approveManualRelease } from "@/features/death-vault/server";

export async function POST(_request, context) {
  return protectedJson(async (userId) => {
    const { itemId } = await context.params;
    return approveManualRelease(userId, itemId);
  });
}
