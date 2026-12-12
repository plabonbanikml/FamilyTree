import { searchFamilyPeople } from "@/features/family-tree/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET(request, { params }) {
  return protectedJson(async (userId) => searchFamilyPeople(userId, (await params).spaceId, new URL(request.url).searchParams.get("q")));
}
