import { getFamilyTree } from "@/features/family-tree/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET(_request, { params }) {
  return protectedJson(async (userId) => getFamilyTree(userId, (await params).spaceId));
}
