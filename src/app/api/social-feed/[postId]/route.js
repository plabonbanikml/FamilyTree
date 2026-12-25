import { protectedJson, readJson } from "@/lib/protectedApi";
import { deleteSocialPost, mutateSocialPost } from "@/features/social-feed/server/feed";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { postId } = await context.params;
    const body = await readJson(request, 12_000);
    return mutateSocialPost(userId, postId, body);
  });
}

export async function DELETE(_request, context) {
  return protectedJson(async (userId) => {
    const { postId } = await context.params;
    return deleteSocialPost(userId, postId);
  });
}
