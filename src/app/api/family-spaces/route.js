import { createFamilySpace, listFamilySpaces } from "@/features/family-management/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function GET() {
  return protectedJson((userId) => listFamilySpaces(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => createFamilySpace(userId, await readJson(request)));
}
