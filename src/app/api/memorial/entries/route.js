import { protectedJson, readJson } from "@/lib/protectedApi";
import { createOwnerEntry, listOwnerEntries } from "@/features/memorial/server";

export async function GET() {
  return protectedJson(async (userId) => listOwnerEntries(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 8_000_000);
    const entry = await createOwnerEntry(userId, body);
    return { entry };
  });
}
