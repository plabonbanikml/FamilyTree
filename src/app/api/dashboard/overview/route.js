import { getPrisma } from "@/lib/prisma";
import { protectedJson } from "@/lib/protectedApi";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const [user, spaceIds] = await Promise.all([
      db.user.findUnique({ where: { id: userId }, select: { id: true, displayName: true, email: true } }),
      getActiveSpaceIds(db, userId),
    ]);

    if (!spaceIds.length) {
      return {
        user,
        spacesCount: 0,
        familyCircle: [],
        upcomingEvents: [],
        activeEmergencies: [],
        careTasks: [],
        recentPosts: [],
        unreadNotifications: 0,
      };
    }

    const now = new Date();
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
    const [persons, upcomingEvents, activeEmergencies, recentPosts, careTasks, unreadNotifications] = await Promise.all([
      db.person.findMany({
        where: { spaceId: spaceIds[0], status: "PUBLISHED" },
        select: { id: true, name: true, gender: true, linkedUserId: true, birthYear: true },
        orderBy: { createdAt: "asc" },
        take: 12,
      }),
      db.familyEvent.findMany({
        where: { spaceId: { in: spaceIds }, endAt: { gte: now } },
        select: { id: true, name: true, category: true, startAt: true, location: true },
        orderBy: { startAt: "asc" },
        take: 5,
      }),
      db.emergencyAlert.findMany({
        where: { spaceId: { in: spaceIds }, lifecycle: "active" },
        select: { id: true, title: true, category: true, priority: true, location: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      db.socialPost.findMany({
        where: { spaceId: { in: spaceIds } },
        select: { id: true, content: true, createdAt: true, author: { select: { displayName: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      db.careTask.findMany({
        where: { spaceId: { in: spaceIds }, cancelled: false, startDate: { lte: today }, endDate: { gte: today } },
        select: { id: true, title: true, instructions: true, timesJson: true,
          occurrences: { where: { date: today }, select: { time: true, status: true } } },
        orderBy: { createdAt: "asc" },
        take: 8,
      }),
      db.notification.count({
        where: { recipientId: userId, readAt: null },
      }),
    ]);

    return {
      user,
      spacesCount: spaceIds.length,
      primarySpaceId: spaceIds[0],
      familyCircle: persons,
      upcomingEvents,
      activeEmergencies,
      recentPosts,
      careTasks: careTasks.flatMap((task) => (Array.isArray(task.timesJson) ? task.timesJson : []).map((time) => ({
        id: task.id,
        title: task.title,
        instructions: task.instructions,
        time,
        status: task.occurrences.find((occurrence) => occurrence.time === time)?.status || "pending",
      }))),
      unreadNotifications,
    };
  });
}
