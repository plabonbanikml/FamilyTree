-- Add a unique RSVP identity per event.
-- Remove duplicate historical rows, retaining the lowest UUID as the canonical row.
DELETE guestFrom
FROM `EventGuest` AS guestFrom
INNER JOIN `EventGuest` AS guestToKeep
  ON guestToKeep.`eventId` = guestFrom.`eventId`
 AND guestToKeep.`userId` = guestFrom.`userId`
 AND guestToKeep.`id` < guestFrom.`id`
WHERE guestFrom.`userId` IS NOT NULL;

CREATE UNIQUE INDEX `EventGuest_eventId_userId_key`
ON `EventGuest`(`eventId`, `userId`);
