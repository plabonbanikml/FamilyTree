import { listChatContacts } from "@/features/messaging/server";
import { protectedJson } from "@/lib/protectedApi";

export async function GET() {
  return protectedJson((userId) => listChatContacts(userId));
}
