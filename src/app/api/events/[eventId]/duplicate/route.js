import { protectedJson } from "@/lib/protectedApi";
import { duplicateEvent } from "@/features/events/server/events";

export async function POST(_request, context) {
  return protectedJson(async (userId) => {
    const { eventId } = await context.params;
    return duplicateEvent(userId, eventId);
  });
}
