import { createInvitation, listInvitations } from "@/features/family-management/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function GET(_request, { params }) {
  return protectedJson(async (userId) => listInvitations(userId, (await params).spaceId));
}

export async function POST(request, { params }) {
  return protectedJson(async (userId) => createInvitation(userId, (await params).spaceId, await readJson(request)));
}
