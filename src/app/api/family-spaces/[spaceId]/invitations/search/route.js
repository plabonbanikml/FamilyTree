import { searchInviteCandidates } from "@/features/family-management/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET(request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId } = await params;
    const query = new URL(request.url).searchParams.get("q") || "";
    return searchInviteCandidates(userId, spaceId, query);
  });
}
