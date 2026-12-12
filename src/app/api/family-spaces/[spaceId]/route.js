import { getFamilyTree } from "@/features/family-tree/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET(request, { params }) {
  const limit = Number(new URL(request.url).searchParams.get("limit")) || 200;
  return protectedJson(async (userId) => getFamilyTree(userId, (await params).spaceId, limit));
}
