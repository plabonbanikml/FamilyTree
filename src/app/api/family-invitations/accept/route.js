import { requestMembership } from "@/features/family-management/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function POST(request) {
  return protectedJson(async (userId) => requestMembership(userId, await readJson(request)));
}
