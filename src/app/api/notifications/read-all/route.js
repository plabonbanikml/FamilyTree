import { markAllNotificationsRead } from "@/features/notifications/server";
import { protectedJson } from "@/lib/protectedApi";

export async function POST() {
  return protectedJson(markAllNotificationsRead);
}
