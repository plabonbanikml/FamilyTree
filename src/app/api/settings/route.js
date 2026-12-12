import { getAccountSettings, updateAccountSettings } from "@/features/settings/server";
import { protectedJson, readJson } from "@/lib/protectedApi";

export async function GET() {
  return protectedJson(getAccountSettings);
}

export async function PATCH(request) {
  return protectedJson(async (userId) => updateAccountSettings(userId, await readJson(request)));
}
