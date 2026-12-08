import { markChatRead } from "@/features/messaging/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function POST(request, { params }) {
  return protectedJson(async (userId) => markChatRead(userId, (await params).threadId, await readJson(request)));
}
