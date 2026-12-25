import { protectedJson, readJson } from "@/lib/protectedApi";
import { voteOnMemorialReport } from "@/features/memorial/server";

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 4_000);
    return voteOnMemorialReport(userId, {
      profileId: String(body.profileId || "").trim(),
      decision: String(body.decision || "").toUpperCase(),
      note: body.note || null,
    });
  });
}
