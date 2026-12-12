import { createChatThread, listChatThreads } from "@/features/messaging/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function GET() {
  return protectedJson((userId) => listChatThreads(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => createChatThread(userId, await readJson(request)));
}
