import { renamePerson } from "@/features/family-tree/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function PATCH(request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId, personId } = await params;
    return renamePerson(userId, spaceId, personId, await readJson(request));
  });
}
