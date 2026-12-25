import { protectedJson, readJson } from "@/lib/protectedApi";
import { quickAddPerson } from "@/features/family-tree/server/people";

export async function POST(request, context) {
  return protectedJson(async (userId) => {
    const { spaceId } = await context.params;
    const body = await readJson(request, 8_000);
    return quickAddPerson(userId, spaceId, body);
  });
}
