import { protectedJson, readJson } from "@/lib/protectedApi";
import { createSocialPost, listSocialFeed } from "@/features/social-feed/server/feed";

export async function GET() {
  return protectedJson((userId) => listSocialFeed(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 2_000_000);
    return createSocialPost(userId, body);
  });
}
