import { protectedJson, readJson } from "@/lib/protectedApi";
import { listBridgeCards, mutateBridgeCard } from "@/features/emergency-bridge/server/cards";

export async function GET() {
  return protectedJson((userId) => listBridgeCards(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 12_000);
    return mutateBridgeCard(userId, body);
  });
}
