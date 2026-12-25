import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { saveInlineMemorialMedia, removeMemorialMedia, queueMemorialMediaFiles } from "@/features/memorial/server/media";
import { serializeEntry } from "@/features/memorial/server/serialize";
import { assertMutableProfile } from "@/features/memorial/server/memorialPolicy";
import { removedMemorialMedia } from "@/features/memorial/domain/mediaSelection";

const ENTRY_CATEGORIES = new Set(["NOTES", "BIOGRAPHY", "LETTERS", "PHOTOS", "WISDOM", "MILESTONES"]);

export async function listOwnerEntries(userId) {
  const db = getPrisma();
  const profile = await db.memorialProfile.findUnique({
    where: { ownerUserId: userId },
    select: { id: true },
  });
  if (!profile) return { entries: [] };
  const entries = await db.memorialEntry.findMany({
    where: { profileId: profile.id },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: { media: true },
  });
  return { entries: entries.map(serializeEntry) };
}

export async function createOwnerEntry(userId, input) {
  const db = getPrisma();
  const profile = await db.memorialProfile.findUnique({
    where: { ownerUserId: userId },
  });
  if (!profile) throw new HttpError("notFound", 404);
  assertMutableProfile(profile);

  const title = String(input.title || "").trim().slice(0, 160);
  const summary = String(input.summary || "").trim();
  if (!title || !summary) throw new HttpError("invalidInput", 400);

  const rawCat = String(input.category || "NOTES").toUpperCase();
  const category = ENTRY_CATEGORIES.has(rawCat) ? rawCat : "NOTES";
  const visibility =
    String(input.visibility || "PRIVATE").toUpperCase() === "MEMORIAL"
      ? "MEMORIAL"
      : "PRIVATE";
  const allowAi = visibility === "MEMORIAL" ? Boolean(input.allowAi) : false;

  const entry = await db.memorialEntry.create({
    data: {
      profileId: profile.id,
      category,
      title,
      year: input.year ? String(input.year).slice(0, 12) : null,
      summary,
      visibility,
      allowAi,
    },
    include: { media: true },
  });
  if (Array.isArray(input.media) && input.media.length) {
    const savedMedia = [];
    try {
      for (const item of input.media.slice(0, 3)) {
        const data = await saveInlineMemorialMedia(entry.id, item);
        if (data) savedMedia.push(data);
      }
      if (savedMedia.length) {
        await db.memorialMedia.createMany({ data: savedMedia });
      }
    } catch (err) {
      await Promise.all(savedMedia.map((item) => removeMemorialMedia(item.storageKey)));
      await db.memorialEntry.delete({ where: { id: entry.id } });
      throw err;
    }
  }
  const withMedia = await db.memorialEntry.findUnique({
    where: { id: entry.id },
    include: { media: true },
  });
  return serializeEntry(withMedia);
}

export async function updateOwnerEntry(userId, entryId, input) {
  const db = getPrisma();
  const entry = await db.memorialEntry.findUnique({
    where: { id: entryId },
    include: { profile: true },
  });
  if (!entry || entry.profile.ownerUserId !== userId) {
    throw new HttpError("notFound", 404);
  }
  assertMutableProfile(entry.profile);

  const data = {};
  if (typeof input.title === "string" && input.title.trim()) {
    data.title = input.title.trim().slice(0, 160);
  }
  if (typeof input.summary === "string" && input.summary.trim()) {
    data.summary = input.summary.trim();
  }
  if (input.year !== undefined) {
    data.year = input.year ? String(input.year).slice(0, 12) : null;
  }
  if (input.category) {
    const rawCat = String(input.category).toUpperCase();
    if (ENTRY_CATEGORIES.has(rawCat)) data.category = rawCat;
  }
  const nextVisibility = input.visibility
    ? String(input.visibility).toUpperCase() === "MEMORIAL"
      ? "MEMORIAL"
      : "PRIVATE"
    : entry.visibility;
  data.visibility = nextVisibility;
  if (nextVisibility !== "MEMORIAL") {
    data.allowAi = false;
  } else if (input.allowAi !== undefined) {
    data.allowAi = Boolean(input.allowAi);
  }

  if (Array.isArray(input.media)) {
    const oldMedia = await db.memorialMedia.findMany({
      where: { entryId },
      select: { id: true, storageKey: true },
    });
    const incomingMedia = input.media.slice(0, 3);
    const removedMedia = removedMemorialMedia(oldMedia, incomingMedia);
    const savedMedia = [];
    try {
      for (const item of incomingMedia) {
        const data = await saveInlineMemorialMedia(entryId, item);
        if (data) savedMedia.push(data);
      }
      await queueMemorialMediaFiles(removedMedia.map((item) => item.storageKey));
      await db.$transaction(async (tx) => {
        await tx.memorialEntry.update({ where: { id: entryId }, data });
        if (removedMedia.length) {
          await tx.memorialMedia.deleteMany({
            where: { entryId, id: { in: removedMedia.map((item) => item.id) } },
          });
        }
        if (savedMedia.length) {
          await tx.memorialMedia.createMany({ data: savedMedia });
        }
      });
      await Promise.all(
        removedMedia.map((item) => removeMemorialMedia(item.storageKey))
      );
    } catch (err) {
      await Promise.all(savedMedia.map((item) => removeMemorialMedia(item.storageKey)));
      throw err;
    }
  } else {
    await db.memorialEntry.update({ where: { id: entryId }, data });
  }
  const withMedia = await db.memorialEntry.findUnique({
    where: { id: entryId },
    include: { media: true },
  });
  return serializeEntry(withMedia);
}

export async function deleteOwnerEntry(userId, entryId) {
  const db = getPrisma();
  const entry = await db.memorialEntry.findUnique({
    where: { id: entryId },
    include: { profile: true },
  });
  if (!entry || entry.profile.ownerUserId !== userId) {
    throw new HttpError("notFound", 404);
  }
  assertMutableProfile(entry.profile);
  const media = await db.memorialMedia.findMany({
    where: { entryId },
    select: { storageKey: true },
  });
  await queueMemorialMediaFiles(media.map((item) => item.storageKey));
  await db.memorialEntry.delete({ where: { id: entryId } });
  await Promise.all(media.map((item) => removeMemorialMedia(item.storageKey)));
  return { deleted: true };
}
