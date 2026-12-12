import { sendChatMessage } from "@/features/messaging/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function POST(request, { params }) {
  return protectedJson(async (userId) => sendChatMessage(userId, (await params).threadId, await readJson(request, 20_000)));
}
