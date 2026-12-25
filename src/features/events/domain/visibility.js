export function isEventManager(event, userId) {
  return event.organizerId === userId ||
    (Array.isArray(event.coOrganizersJson) && event.coOrganizersJson.includes(userId));
}

export function canViewEvent(event, userId, linkedPersonIds) {
  if (event.visibility === "family" || isEventManager(event, userId)) return true;
  return event.guests.some(
    (guest) => guest.userId === userId || (guest.personId && linkedPersonIds.has(guest.personId))
  );
}
