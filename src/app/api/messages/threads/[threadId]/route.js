import { getChatThread, updateChatThread } from "@/features/messaging/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function GET(request, { params }) {
  return protectedJson(async (userId) => getChatThread(userId, (await params).threadId,
    new URL(request.url).searchParams.get("before")));
}

export async function PATCH(request, { params }) {
  return protectedJson(async (userId) => updateChatThread(userId, (await params).threadId, await readJson(request)));
}
