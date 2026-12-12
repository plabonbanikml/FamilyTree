import { leaveFamilySpace } from "@/features/family-management/server";
import { protectedJson } from "@/lib/protectedApi";

export async function POST(_request, { params }) {
  return protectedJson(async (userId) => leaveFamilySpace(userId, (await params).spaceId));
}
