import { exportAccountData } from "@/features/settings/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET() {
  return protectedJson(exportAccountData);
}
