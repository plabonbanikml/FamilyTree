import { respondToInvitation } from "@/features/family-management/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function POST(request, { params }) {
  return protectedJson(async (userId) => {
    const { invitationId } = await params;
    const { decision } = await readJson(request);
    return respondToInvitation(userId, invitationId, decision);
  });
}
