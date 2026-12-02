import { listMyConnections } from "@/features/profile/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET() {
  return protectedJson((userId) => listMyConnections(userId));
}
