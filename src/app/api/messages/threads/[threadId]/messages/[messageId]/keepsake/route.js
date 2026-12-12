import { getPrisma } from "@/lib/prisma";
import { protectedJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";

export async function PATCH(_request, context) {
  return protectedJson(async (userId) => {
    const { threadId, messageId } = await context.params;
    const db = getPrisma();

    const participant = await db.chatParticipant.findUnique({
      where: { threadId_userId: { threadId, userId } },
    });
    if (!participant || !participant.active) throw new HttpError("forbidden", 403);

    const msg = await db.chatMessage.findFirst({ where: { id: messageId, threadId } });
    if (!msg) throw new HttpError("notFound", 404);

    const updated = await db.chatMessage.update({
      where: { id: msg.id },
      data: { isKeepsake: !msg.isKeepsake },
      select: { id: true, isKeepsake: true },
    });

    return { message: updated };
  });
}
