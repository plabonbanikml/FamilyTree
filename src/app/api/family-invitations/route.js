import { listMyOpenInvitations } from "@/features/family-management/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET() {
  return protectedJson((userId) => listMyOpenInvitations(userId));
}
