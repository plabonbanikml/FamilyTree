import { revokeInvitation } from "@/features/family-management/server";
import { protectedJson } from "@/lib/protectedApi";

export async function PATCH(_request, { params }) {
  return protectedJson(async (userId) => {
    const { spaceId, invitationId } = await params;
    return revokeInvitation(userId, spaceId, invitationId);
  });
}
