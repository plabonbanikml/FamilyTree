import { protectedJson } from "@/lib/protectedApi";
import { toggleMessageKeepsake } from "@/features/messaging/server";

export async function PATCH(_request, context) {
  return protectedJson(async (userId) => {
    const { threadId, messageId } = await context.params;
    return toggleMessageKeepsake(userId, threadId, messageId);
  });
}
