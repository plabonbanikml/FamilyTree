import { protectedJson, readJson } from "@/lib/protectedApi";
import { createMemorialTribute } from "@/features/memorial/server";

export async function POST(request, context) {
  return protectedJson(async (userId) => {
    const { profileId } = await context.params;
    const body = await readJson(request, 6_000);
    const tribute = await createMemorialTribute(userId, profileId, body);
    return { tribute };
  });
}
