import "server-only";

export const EVENT_INCLUDE = {
  organizer: { select: { id: true, displayName: true } },
  guests: true,
  tasks: { orderBy: { createdAt: "asc" } },
  expenses: { orderBy: { createdAt: "asc" } },
  contributions: { orderBy: { createdAt: "asc" } },
  polls: { orderBy: { createdAt: "asc" } },
  comments: {
    orderBy: { createdAt: "asc" },
    include: { author: { select: { id: true, displayName: true } } },
  },
};

export function serializeEvent(ev) {
  return {
    id: ev.id,
    spaceId: ev.spaceId,
    name: ev.name,
    category: ev.category,
    mode: ev.mode,
    description: ev.description || "",
    start: ev.startAt.toISOString().slice(0, 16),
    end: ev.endAt.toISOString().slice(0, 16),
    location: ev.location || "",
    allDay: ev.allDay,
    visibility: ev.visibility,
    reminder: ev.reminder,
    recurrence: ev.recurrence,
    budget: ev.budget,
    cover: ev.coverUrl || null,
    photos: Array.isArray(ev.photosJson) ? ev.photosJson : [],
    organizerId: ev.organizerId,
    organizerName: ev.organizer?.displayName || "Family member",
    coOrganizers: Array.isArray(ev.coOrganizersJson) ? ev.coOrganizersJson : [],
    agenda: Array.isArray(ev.agendaJson) ? ev.agendaJson : [],
    announcements: Array.isArray(ev.announcementsJson) ? ev.announcementsJson : [],
    guests: (ev.guests || []).map((g) => ({
      id: g.id,
      personId: g.personId,
      userId: g.userId,
      name: g.guestName,
      rsvp: g.rsvp,
      partySize: g.partySize,
    })),
    tasks: (ev.tasks || []).map((task) => ({
      id: task.id,
      title: task.title,
      assignee: task.assigneeName,
      due: task.dueDate || "",
      priority: task.priority,
      done: task.done,
    })),
    expenses: (ev.expenses || []).map((ex) => ({
      id: ex.id,
      name: ex.name,
      category: ex.category,
      amount: ex.amount,
      paidBy: ex.paidByName,
      status: ex.status,
    })),
    contributions: (ev.contributions || []).map((c) => ({
      id: c.id,
      memberName: c.memberName,
      amount: c.amount,
      status: c.status,
    })),
    polls: (ev.polls || []).map((p) => ({
      id: p.id,
      question: p.question,
      options: Array.isArray(p.optionsJson) ? p.optionsJson : [],
      voterIds: Array.isArray(p.voterIdsJson) ? p.voterIdsJson : [],
      closed: p.closed,
    })),
    comments: (ev.comments || []).map((c) => ({
      id: c.id,
      authorId: c.authorId,
      authorName: c.author?.displayName || "Family member",
      text: c.text,
      time: c.createdAt.toISOString(),
    })),
  };
}
