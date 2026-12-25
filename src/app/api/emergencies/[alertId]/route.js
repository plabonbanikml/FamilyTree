import { protectedJson, readJson } from "@/lib/protectedApi";
import { updateEmergencyAlert } from "@/features/emergency/server/alerts";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { alertId } = await context.params;
    const body = await readJson(request, 12_000);
    return updateEmergencyAlert(userId, alertId, body);
  });
}
