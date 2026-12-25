import { protectedJson } from "@/lib/protectedApi";
import { deleteMemorialTribute } from "@/features/memorial/server";

export async function DELETE(_request, context) {
  return protectedJson(async (userId) => {
    const { profileId, tributeId } = await context.params;
    return deleteMemorialTribute(userId, profileId, tributeId);
  });
}
