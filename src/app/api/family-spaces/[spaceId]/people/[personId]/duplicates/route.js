import { findPossibleDuplicates } from "@/features/family-tree/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET(_request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId, personId } = await params;
    return findPossibleDuplicates(userId, spaceId, personId);
  });
}
