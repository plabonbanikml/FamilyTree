import { protectedJson, readJson } from "@/lib/protectedApi";
import {
  createCelebrationWish,
  listCelebrationWishes,
} from "@/features/events/server/wishes";

export async function GET() {
  return protectedJson(listCelebrationWishes);
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 6_000);
    return createCelebrationWish(userId, body);
  });
}
