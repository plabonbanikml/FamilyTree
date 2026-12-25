import { protectedJson } from "@/lib/protectedApi";
import { getDashboardOverview } from "@/features/dashboard/server/overview";

export async function GET() {
  return protectedJson((userId) => getDashboardOverview(userId));
}
