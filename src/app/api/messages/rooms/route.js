import { protectedJson, readJson } from "@/lib/protectedApi";
import {
  createLiveRoom,
  listLiveRooms,
} from "@/features/messaging/server/rooms";

export async function GET() {
  return protectedJson(listLiveRooms);
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 6_000);
    return createLiveRoom(userId, body);
  });
}
