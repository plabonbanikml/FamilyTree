import { protectedJson, readJson } from "@/lib/protectedApi";
import {
  listMemorialProtocolInbox,
  submitMemorialPassingReport,
} from "@/features/memorial/server";

export async function GET() {
  return protectedJson((userId) => listMemorialProtocolInbox(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 4_000);
    return submitMemorialPassingReport(userId, {
      profileId: String(body.profileId || "").trim(),
      evidenceName: body.evidenceName || null,
    });
  });
}
