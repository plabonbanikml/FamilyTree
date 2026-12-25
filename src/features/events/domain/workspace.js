import { getDefaultCover } from "@/features/events/utils/events";

export function mapApiEvents(events) {
  return Array.isArray(events)
    ? events.map((event) => ({
        ...event,
        cover: event.cover || getDefaultCover(event.category),
        guests: (event.guests || []).map((guest) => ({
          id: guest.userId || guest.personId || guest.id,
          personId: guest.personId || null,
          userId: guest.userId || null,
          name: guest.name,
          rsvp: guest.rsvp,
        })),
        coOrganizers: Array.isArray(event.coOrganizers) ? event.coOrganizers : [],
        photos: Array.isArray(event.photos) ? event.photos : [],
      }))
    : [];
}

export function upcomingEvents(events, now) {
  return events
    .filter((event) => new Date(event.end) >= now)
    .sort((a, b) => new Date(a.start) - new Date(b.start));
}

export function filterEvents(events, { section, category, query, now, userId }) {
  const search = query.trim().toLocaleLowerCase();
  return events
    .filter((event) => {
      const isPast = new Date(event.end) < now;
      const matchesSection = section === "past"
        ? isPast
        : section === "mine"
          ? event.organizerId === userId && !isPast
          : !isPast;
      return matchesSection &&
        (category === "all" || event.category === category) &&
        (event.name || "").toLocaleLowerCase().includes(search);
    })
    .sort((a, b) => section === "past"
      ? new Date(b.start) - new Date(a.start)
      : new Date(a.start) - new Date(b.start));
}
