import { transferFamilyOwnership } from "@/features/family-management/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function POST(request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId } = await params;
    const { targetUserId } = await readJson(request);
    return transferFamilyOwnership(userId, spaceId, targetUserId);
  });
}
