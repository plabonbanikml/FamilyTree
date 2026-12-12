import { undoPeopleMerge } from "@/features/family-tree/server";
import { protectedJson } from "@/lib/protectedApi";

export async function POST(_request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId, mergeEventId } = await params;
    return undoPeopleMerge(userId, spaceId, mergeEventId);
  });
}
