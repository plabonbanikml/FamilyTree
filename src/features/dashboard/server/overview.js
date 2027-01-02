import "server-only";
import { getPrisma } from "@/lib/prisma";
import { getActiveSpaceIds } from "@/lib/activeSpaces";
import { resolveVisibleUserAvatar } from "@/lib/avatarUrl";

const AVATAR_USER_SELECT = {
  id: true,
  displayName: true,
  image: true,
  profile: { select: { visibleToFamily: true } },
  profileImages: {
    where: { kind: "avatar" },
    select: { kind: true, updatedAt: true },
  },
};

export async function getDashboardOverview(userId) {
  const db = getPrisma();
  const [user, spaceIds, ownMemorial] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { id: true, displayName: true, email: true } }),
    getActiveSpaceIds(db, userId),
    db.memorialProfile.findUnique({
      where: { ownerUserId: userId },
      select: { id: true, displayName: true, stage: true },
    }),
  ]);

  const buildMemorialSummary = (publishedMemorial = null) => ({
    hasOwnArchive: Boolean(ownMemorial),
    ownDisplayName: ownMemorial?.displayName || null,
    ownStage: ownMemorial?.stage || null,
    publishedMemorial: publishedMemorial || null,
  });

  if (!spaceIds.length) {
    return {
      user,
      spacesCount: 0,
      familyCircle: [],
      upcomingEvents: [],
      activeEmergencies: [],
      recentPosts: [],
      unreadNotifications: 0,
      memorialSummary: buildMemorialSummary(null),
    };
  }

  const now = new Date();
  const primaryMembership = await db.membership.findUnique({
    where: { spaceId_userId: { spaceId: spaceIds[0], userId } },
    select: { role: true, status: true },
  });
  const canSeeRestrictedPrimary =
    primaryMembership?.status === "ACTIVE" &&
    ["OWNER", "ADMIN"].includes(primaryMembership.role);

  const [persons, upcomingEvents, activeEmergencies, recentPosts, unreadNotifications, publishedMemorial] = await Promise.all([
    db.person.findMany({
      where: {
        spaceId: spaceIds[0],
        status: "PUBLISHED",
        ...(canSeeRestrictedPrimary
          ? {}
          : {
              OR: [
                { visibility: { not: "RESTRICTED" } },
                { linkedUserId: userId },
              ],
            }),
      },
      select: {
        id: true,
        name: true,
        gender: true,
        linkedUserId: true,
        birthYear: true,
        linkedUser: { select: AVATAR_USER_SELECT },
      },
      orderBy: { createdAt: "asc" },
      take: 12,
    }),
    db.familyEvent.findMany({
      where: {
        spaceId: { in: spaceIds },
        endAt: { gte: now },
      },
      select: {
        id: true,
        name: true,
        category: true,
        startAt: true,
        location: true,
        visibility: true,
        organizerId: true,
        coOrganizersJson: true,
        guests: { select: { userId: true, personId: true } },
      },
      orderBy: { startAt: "asc" },
      take: 5,
    }),
    db.emergencyAlert.findMany({
      where: { spaceId: { in: spaceIds }, lifecycle: "active" },
      select: {
        id: true,
        title: true,
        category: true,
        priority: true,
        location: true,
        createdAt: true,
        visibility: true,
        authorId: true,
        coordinatorsJson: true,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.socialPost.findMany({
      where: { spaceId: { in: spaceIds } },
      select: {
        id: true,
        content: true,
        createdAt: true,
        visibility: true,
        authorId: true,
        author: { select: AVATAR_USER_SELECT },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.notification.count({
      where: { recipientId: userId, readAt: null },
    }),
    db.memorialProfile.findFirst({
      where: {
        spaceId: { in: spaceIds },
        stage: "PUBLISHED",
        publishMemorial: true,
        audience: { in: ["FAMILY", "PUBLIC"] },
      },
      select: { id: true, displayName: true },
      orderBy: { publishedAt: "desc" },
    }),
  ]);

  const guestPersonIds = [
    ...new Set(
      upcomingEvents.flatMap((event) =>
        (event.guests || []).map((guest) => guest.personId).filter(Boolean)
      )
    ),
  ];
  const linkedGuestPersons = guestPersonIds.length
    ? await db.person.findMany({
        where: { id: { in: guestPersonIds }, linkedUserId: userId },
        select: { id: true },
      })
    : [];
  const linkedGuestPersonIds = new Set(
    linkedGuestPersons.map((person) => person.id)
  );
  const visibleUpcomingEvents = upcomingEvents.filter(
    (event) =>
      event.visibility === "family" ||
      event.organizerId === userId ||
      (Array.isArray(event.coOrganizersJson) &&
        event.coOrganizersJson.includes(userId)) ||
      (event.guests || []).some(
        (guest) =>
          guest.userId === userId ||
          linkedGuestPersonIds.has(guest.personId)
      )
  );
  const visibleEmergencies = activeEmergencies.filter(
    (alert) =>
      alert.visibility !== "selected" ||
      alert.authorId === userId ||
      (Array.isArray(alert.coordinatorsJson) &&
        alert.coordinatorsJson.includes(userId))
  );
  const visibleRecentPosts = recentPosts.filter(
    (post) =>
      post.visibility === "family" ||
      post.visibility === "public" ||
      post.authorId === userId
  );

  const familyCircle = persons.map((person) => ({
    id: person.id,
    name: person.name,
    gender: person.gender,
    linkedUserId: person.linkedUserId,
    birthYear: person.birthYear,
    avatar: resolveVisibleUserAvatar(person.linkedUser, userId),
  }));
  const serializedRecentPosts = visibleRecentPosts.map((post) => ({
    id: post.id,
    content: post.content,
    createdAt: post.createdAt,
    visibility: post.visibility,
    authorId: post.authorId,
    author: { displayName: post.author?.displayName || "" },
    authorAvatar: resolveVisibleUserAvatar(post.author, userId),
  }));

  return {
    user,
    spacesCount: spaceIds.length,
    primarySpaceId: spaceIds[0],
    familyCircle,
    upcomingEvents: visibleUpcomingEvents,
    activeEmergencies: visibleEmergencies,
    recentPosts: serializedRecentPosts,
    unreadNotifications,
    memorialSummary: buildMemorialSummary(publishedMemorial),
  };
}
