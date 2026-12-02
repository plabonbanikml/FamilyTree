import { getFamilyMemberProfile } from "@/features/profile/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET(_request, { params }) {
  return protectedJson(async (userId) => getFamilyMemberProfile(userId, (await params).personId));
}
