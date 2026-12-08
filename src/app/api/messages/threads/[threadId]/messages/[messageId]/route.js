import { editChatMessage, deleteChatMessage } from "@/features/messaging/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function PATCH(request, { params }) {
  return protectedJson(async (userId) => {
    const { threadId, messageId } = await params;
    return editChatMessage(userId, threadId, messageId, await readJson(request, 20_000));
  });
}

export async function DELETE(_request, { params }) {
  return protectedJson(async (userId) => {
    const { threadId, messageId } = await params;
    return deleteChatMessage(userId, threadId, messageId);
  });
}
