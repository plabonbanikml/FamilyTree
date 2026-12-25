export function removedMemorialMedia(existingMedia, incomingMedia) {
  const existingIds = new Set(existingMedia.map((item) => item.id));
  const retainedIds = new Set(incomingMedia
    .filter((item) => existingIds.has(item?.id) && !String(item?.url || "").startsWith("data:"))
    .map((item) => item.id));
  return existingMedia.filter((item) => !retainedIds.has(item.id));
}
