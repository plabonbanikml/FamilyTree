import { protectedJson, readJson } from "@/lib/protectedApi";
import { listFriendsOverview, mutateFriendship } from "@/features/friends/server/friends";

export async function GET() {
  return protectedJson((userId) => listFriendsOverview(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 4_000);
    return mutateFriendship(userId, body);
  });
}
