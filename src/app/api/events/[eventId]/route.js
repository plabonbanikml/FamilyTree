import { protectedJson } from "@/lib/protectedApi";
import { deleteEvent, updateEvent } from "@/features/events/server/eventDetails";

export async function PATCH(request, { params }) {
  const { eventId } = await params;
  return protectedJson((userId) => updateEvent(userId, eventId, request));
}

export async function DELETE(_request, { params }) {
  const { eventId } = await params;
  return protectedJson((userId) => deleteEvent(userId, eventId));
}
