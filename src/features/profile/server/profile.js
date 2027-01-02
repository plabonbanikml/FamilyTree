import "server-only";
import { getPrisma } from "@/lib/prisma";
import { toIsoDate } from "@/lib/dateUtils";
import { buildUserAvatarUrl } from "@/lib/avatarUrl";
import { HttpError } from "@/lib/httpError";

const PROFILE_SELECT = {
  bio: true, location: true, occupation: true, education: true, phone: true,
  visibleToFamily: true, showBirthday: true, showContact: true, revision: true,
};

function dateOnly(value) {
  return toIsoDate(value);
}

function cleanText(value, limit) {
  if (typeof value !== "string" || value.length > limit) throw new HttpError("invalidInput");
  return value.trim() || null;
}

function imageUrls(images, personId = null) {
  const query = personId ? `?personId=${encodeURIComponent(personId)}` : "";
  return Object.fromEntries(["avatar", "cover"].map((kind) => {
    const image = images.find((item) => item.kind === kind);
    return [kind, image ? `/api/profile/images/${kind}${query}${query ? "&" : "?"}v=${image.updatedAt.getTime()}` : null];
  }));
}

export async function getMyProfile(userId) {
  const user = await getPrisma().user.findUnique({ where: { id: userId }, select: {
    id: true, displayName: true, email: true, dateOfBirth: true,
    profile: { select: PROFILE_SELECT },
    profileImages: { select: { kind: true, updatedAt: true } },
  } });
  if (!user) throw new HttpError("notFound", 404);
  return {
    id: user.id, displayName: user.displayName, email: user.email,
    dateOfBirth: dateOnly(user.dateOfBirth),
    bio: user.profile?.bio || "", location: user.profile?.location || "",
    occupation: user.profile?.occupation || "", education: user.profile?.education || "",
    phone: user.profile?.phone || "", visibleToFamily: user.profile?.visibleToFamily ?? false,
    showBirthday: user.profile?.showBirthday ?? false, showContact: user.profile?.showContact ?? false,
    revision: user.profile?.revision ?? 0,
    images: imageUrls(user.profileImages),
  };
}

export async function updateMyProfile(userId, input) {
  const displayName = cleanText(input?.displayName, 120);
  if (!displayName || !Number.isSafeInteger(input?.revision) || input.revision < 0 ||
    ["visibleToFamily", "showBirthday", "showContact"].some((key) => typeof input[key] !== "boolean"))
    throw new HttpError("invalidInput");
  const date = input.dateOfBirth === null ? null : typeof input.dateOfBirth === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.dateOfBirth)
    ? new Date(`${input.dateOfBirth}T12:00:00.000Z`) : null;
  if (!date || Number.isNaN(date.getTime()) || dateOnly(date) !== input.dateOfBirth || date > new Date()) throw new HttpError("invalidInput");
  const fields = {
    bio: cleanText(input.bio, 500), location: cleanText(input.location, 120),
    occupation: cleanText(input.occupation, 120), education: cleanText(input.education, 160),
    phone: cleanText(input.phone, 40), visibleToFamily: input.visibleToFamily,
    showBirthday: input.showBirthday, showContact: input.showContact,
  };
  const db = getPrisma();
  await db.$transaction(async (tx) => {
    await tx.userProfile.upsert({ where: { userId }, create: { userId }, update: {} });
    const changed = await tx.userProfile.updateMany({ where: { userId, revision: input.revision }, data: { ...fields, revision: { increment: 1 } } });
    if (changed.count !== 1) throw new HttpError("conflict", 409);
    await tx.user.update({ where: { id: userId }, data: { displayName, dateOfBirth: date } });
  });
  return getMyProfile(userId);
}

async function permittedPerson(actorId, personId) {
  const person = await getPrisma().person.findFirst({ where: {
    id: personId, status: "PUBLISHED",
    space: { memberships: { some: { userId: actorId, status: "ACTIVE" } } },
    OR: [
      { visibility: "FAMILY" }, { linkedUserId: actorId },
      { space: { memberships: { some: { userId: actorId, status: "ACTIVE", role: { in: ["OWNER", "ADMIN"] } } } } },
    ],
  }, select: {
    id: true, name: true, lang: true, linkedUserId: true,
    linkedUser: { select: { displayName: true, dateOfBirth: true,
      profile: { select: PROFILE_SELECT },
      profileImages: { select: { kind: true, updatedAt: true } },
    } },
  } });
  if (!person) throw new HttpError("notFound", 404);
  return person;
}

export async function getFamilyMemberProfile(actorId, personId) {
  const person = await permittedPerson(actorId, personId);
  const account = person.linkedUser;
  if (!account || (person.linkedUserId !== actorId && !account.profile?.visibleToFamily)) {
    return { personId: person.id, name: person.name, lang: person.lang, private: true, isSelf: person.linkedUserId === actorId };
  }
  return {
    personId: person.id, name: account.displayName, lang: person.lang, private: false, isSelf: person.linkedUserId === actorId,
    bio: account.profile?.bio || "", location: account.profile?.location || "",
    occupation: account.profile?.occupation || "", education: account.profile?.education || "",
    dateOfBirth: account.profile?.showBirthday ? dateOnly(account.dateOfBirth) : null,
    phone: account.profile?.showContact ? account.profile?.phone || "" : null,
    images: imageUrls(account.profileImages, person.id),
  };
}

export async function listMyConnections(userId) {
  const db = getPrisma();
  const ownPeople = await db.person.findMany({ where: {
    linkedUserId: userId, status: "PUBLISHED",
    space: { memberships: { some: { userId, status: "ACTIVE" } } },
  }, select: { id: true, spaceId: true } });
  if (!ownPeople.length) return [];
  const ids = ownPeople.map((person) => person.id);
  const edges = await db.relationship.findMany({ where: {
    OR: [{ fromPersonId: { in: ids } }, { toPersonId: { in: ids } }],
  }, select: {
    id: true, type: true, fromPersonId: true, toPersonId: true,
    fromPerson: { select: { id: true, name: true, lang: true, status: true, visibility: true, linkedUserId: true } },
    toPerson: { select: { id: true, name: true, lang: true, status: true, visibility: true, linkedUserId: true } },
  }, take: 20, orderBy: { createdAt: "desc" } });
  return edges.map((edge) => {
    const other = ids.includes(edge.fromPersonId) ? edge.toPerson : edge.fromPerson;
    return other.status === "PUBLISHED" && (other.visibility === "FAMILY" || other.linkedUserId === userId)
      ? { id: other.id, name: other.name, lang: other.lang, type: edge.type.toLowerCase() } : null;
  }).filter(Boolean);
}

export async function getProfileImage(actorId, kind, personId, targetUserId = null) {
  if (!["avatar", "cover"].includes(kind)) throw new HttpError("notFound", 404);
  const db = getPrisma();
  let userId = actorId;
  if (personId) {
    const person = await permittedPerson(actorId, personId);
    if (!person.linkedUserId || (person.linkedUserId !== actorId && !person.linkedUser?.profile?.visibleToFamily)) throw new HttpError("notFound", 404);
    userId = person.linkedUserId;
  } else if (targetUserId && targetUserId !== actorId) {
    if (kind !== "avatar" || typeof targetUserId !== "string" || targetUserId.length > 36) {
      throw new HttpError("notFound", 404);
    }
    const target = await db.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, profile: { select: { visibleToFamily: true } } },
    });
    if (!target?.profile?.visibleToFamily) throw new HttpError("notFound", 404);
    const [sharedSpace, friend] = await Promise.all([
      db.membership.findFirst({
        where: {
          userId: actorId,
          status: "ACTIVE",
          space: { memberships: { some: { userId: targetUserId, status: "ACTIVE" } } },
        },
        select: { id: true },
      }),
      db.friendConnection.findFirst({
        where: {
          status: "ACCEPTED",
          OR: [
            { requesterId: actorId, addresseeId: targetUserId },
            { requesterId: targetUserId, addresseeId: actorId },
          ],
        },
        select: { id: true },
      }),
    ]);
    if (!sharedSpace && !friend) throw new HttpError("notFound", 404);
    userId = targetUserId;
  }
  const image = await db.profileImage.findUnique({ where: { userId_kind: { userId, kind } }, select: { data: true, contentType: true } });
  if (!image) throw new HttpError("notFound", 404);
  return image;
}

export async function saveProfileImage(userId, kind, contentType, bytes) {
  if (!["avatar", "cover"].includes(kind)) throw new HttpError("notFound", 404);
  const signatures = {
    "image/png": bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47,
    "image/jpeg": bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
    "image/webp": bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP",
  };
  if (!signatures[contentType] || bytes.length === 0 || bytes.length > (kind === "avatar" ? 2_000_000 : 4_000_000)) throw new HttpError("invalidImage");
  const db = getPrisma();
  const saved = await db.profileImage.upsert({
    where: { userId_kind: { userId, kind } },
    create: { userId, kind, contentType, data: bytes },
    update: { contentType, data: bytes },
    select: { updatedAt: true },
  });
  const url =
    kind === "avatar"
      ? buildUserAvatarUrl(userId, saved.updatedAt)
      : `/api/profile/images/cover?v=${saved.updatedAt.getTime()}`;
  if (kind === "avatar") {
    await db.user.update({ where: { id: userId }, data: { image: url } });
  }
  return { ok: true, url };
}

export async function deleteProfileImage(userId, kind) {
  if (!["avatar", "cover"].includes(kind)) throw new HttpError("notFound", 404);
  const db = getPrisma();
  await db.profileImage.deleteMany({ where: { userId, kind } });
  if (kind === "avatar") {
    await db.user.update({ where: { id: userId }, data: { image: null } });
  }
  return { ok: true };
}
