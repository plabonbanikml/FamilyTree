export function isEventManager(event, userId) {
  if (!event || !userId) return false;
  const coOrganizers = Array.isArray(event.coOrganizersJson)
    ? event.coOrganizersJson
    : Array.isArray(event.coOrganizers)
      ? event.coOrganizers
      : [];
  return event.organizerId === userId || coOrganizers.includes(userId);
}

export function canViewEvent(event, userId, linkedPersonIds) {
  if (event.visibility === "family" || isEventManager(event, userId)) return true;
  return event.guests.some(
    (guest) => guest.userId === userId || (guest.personId && linkedPersonIds.has(guest.personId))
  );
}
