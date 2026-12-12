import { getPrisma } from "@/lib/prisma";
import { protectedJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

export async function POST(_request, context) {
  return protectedJson(async (userId) => {
    const { eventId } = await context.params;
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);

    const existing = await db.familyEvent.findFirst({
      where: { id: eventId, spaceId: { in: spaceIds } },
    });
    if (!existing) throw new HttpError("notFound", 404);

    const weekMs = 7 * 86400000;
    const copy = await db.familyEvent.create({
      data: {
        spaceId: existing.spaceId,
        organizerId: userId,
        name: `${existing.name} (copy)`.slice(0, 120),
        category: existing.category,
        mode: existing.mode,
        description: existing.description,
        startAt: new Date(existing.startAt.getTime() + weekMs),
        endAt: new Date(existing.endAt.getTime() + weekMs),
        location: existing.location,
        allDay: existing.allDay,
        visibility: existing.visibility,
        reminder: existing.reminder,
        recurrence: existing.recurrence,
        budget: existing.budget,
        agendaJson: existing.agendaJson || [],
        announcementsJson: [],
      },
    });

    return { eventId: copy.id, name: copy.name, start: copy.startAt.toISOString().slice(0, 16) };
  });
}
