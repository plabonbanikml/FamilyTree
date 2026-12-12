import { getFamilyBranch } from "@/features/family-tree/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET(request, { params }) {
  return protectedJson(async (userId) => {
    const url = new URL(request.url);
    return getFamilyBranch(userId, (await params).spaceId, url.searchParams.get("focusId"), url.searchParams.get("direction") || "all");
  });
}
