import { protectedJson, readJson } from "@/lib/protectedApi";
import { createEmergencyAlert, listEmergencyAlerts } from "@/features/emergency/server/alerts";

export async function GET() {
  return protectedJson((userId) => listEmergencyAlerts(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJson(request, 12_000);
    return createEmergencyAlert(userId, body);
  });
}
