import { protectedJson, readJson } from "@/lib/protectedApi";
import { replaceMemorialVerifiers } from "@/features/memorial/server";

export async function PUT(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 8_000);
    return replaceMemorialVerifiers(
      userId,
      Array.isArray(body.verifierIds) ? body.verifierIds : []
    );
  });
}
