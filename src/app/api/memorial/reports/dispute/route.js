import { protectedJson, readJson } from "@/lib/protectedApi";
import { disputeMemorialReport } from "@/features/memorial/server";

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 4_000).catch(() => ({}));
    return disputeMemorialReport(userId, {
      action: body.action === "clear" ? "clear" : "freeze",
      reason: body.reason || "",
    });
  });
}
