import { listNotifications } from "@/features/notifications/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET(request) {
  return protectedJson((userId) => {
    const offset = Number(new URL(request.url).searchParams.get("offset") || 0);
    return listNotifications(userId, offset);
  });
}
