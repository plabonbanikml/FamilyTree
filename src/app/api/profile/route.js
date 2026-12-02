import { getMyProfile, updateMyProfile } from "@/features/profile/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function GET() {
  return protectedJson((userId) => getMyProfile(userId));
}

export async function PATCH(request) {
  return protectedJson(async (userId) => updateMyProfile(userId, await readJson(request)));
}
