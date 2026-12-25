import { protectedJson } from "@/lib/protectedApi";
import { createEvent, listEventsOverview } from "@/features/events/server/events";

export async function GET() {
  return protectedJson(listEventsOverview);
}

export async function POST(request) {
  return protectedJson((userId) => createEvent(userId, request));
}
