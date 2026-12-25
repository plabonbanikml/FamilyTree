import { protectedJson } from "@/lib/protectedApi";
import { createCareAction, listCareOverview } from "@/features/family-care/server/care";

export async function GET() {
  return protectedJson(listCareOverview);
}

export async function POST(request) {
  return protectedJson((userId) => createCareAction(userId, request));
}
