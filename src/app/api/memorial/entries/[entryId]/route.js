import { protectedJson, readJson } from "@/lib/protectedApi";
import { deleteOwnerEntry, updateOwnerEntry } from "@/features/memorial/server";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { entryId } = await context.params;
    const body = await readJson(request, 8_000_000);
    const entry = await updateOwnerEntry(userId, entryId, body);
    return { entry };
  });
}

export async function DELETE(_request, context) {
  return protectedJson(async (userId) => {
    const { entryId } = await context.params;
    return deleteOwnerEntry(userId, entryId);
  });
}
