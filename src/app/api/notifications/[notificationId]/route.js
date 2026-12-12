import { markNotificationRead } from "@/features/notifications/server";
import { protectedJson } from "@/lib/protectedApi";

export async function PATCH(_request, { params }) {
  return protectedJson(async (userId) => markNotificationRead(userId, (await params).notificationId));
}
