import { protectedJson, readJson } from "@/lib/protectedApi";
import { toggleMemorialCandle } from "@/features/memorial/server";

export async function POST(request, context) {
  return protectedJson(async (userId) => {
    const { profileId } = await context.params;
    const body = await readJson(request, 2_000);
    return toggleMemorialCandle(
      userId,
      profileId,
      body.inviteToken || null
    );
  });
}
