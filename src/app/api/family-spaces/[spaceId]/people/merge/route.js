import { mergePeople } from "@/features/family-tree/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function POST(request, { params }) {
  return protectedJson(async (userId) => mergePeople(userId, (await params).spaceId, await readJson(request)));
}
