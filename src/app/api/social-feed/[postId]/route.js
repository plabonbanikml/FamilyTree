import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { postId } = await context.params;
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    const post = await db.socialPost.findFirst({
      where: { id: postId, spaceId: { in: spaceIds } },
    });
    if (!post) throw new HttpError("notFound", 404);
    if (post.authorId !== userId) {
      let allowed = post.visibility === "family" || post.visibility === "public";
      if (post.visibility === "profile") {
        const friend = await db.friendConnection.findFirst({
          where: {
            status: "ACCEPTED",
            OR: [
              { requesterId: userId, addresseeId: post.authorId },
              { requesterId: post.authorId, addresseeId: userId },
            ],
          },
          select: { id: true },
        });
        allowed = Boolean(friend);
      }
      if (!allowed) throw new HttpError("forbidden", 403);
    }

    const body = await readJson(request, 12_000);
    if (body.action === "toggleLike") {
      const existing = await db.socialReaction.findUnique({
        where: { postId_userId: { postId, userId } },
      });
      if (existing) {
        await db.socialReaction.delete({ where: { id: existing.id } });
      } else {
        await db.socialReaction.create({ data: { postId, userId, kind: "heart" } });
      }
    } else if (body.action === "addComment") {
      const text = String(body.text || "").trim();
      if (!text) throw new HttpError("invalidInput", 400);
      await db.socialComment.create({ data: { postId, authorId: userId, text } });
    } else if (body.action === "editComment") {
      const commentId = String(body.commentId || "");
      const text = String(body.text || "").trim();
      if (!commentId || !text) throw new HttpError("invalidInput", 400);
      await db.socialComment.updateMany({
        where: { id: commentId, postId, authorId: userId },
        data: { text },
      });
    } else if (body.action === "deleteComment") {
      const commentId = String(body.commentId || "");
      if (!commentId) throw new HttpError("invalidInput", 400);
      await db.socialComment.deleteMany({
        where: { id: commentId, postId, authorId: userId },
      });
    } else if (body.action === "shareToProfile") {
      await db.socialPost.create({
        data: {
          spaceId: post.spaceId,
          authorId: userId,
          content: String(body.note || post.content).trim(),
          imageUrl: post.imageUrl,
          category: post.category,
          visibility: "profile",
          sharedToProfile: true,
          sharedFromPostId: post.id,
        },
      });
    } else if (body.action === "edit" && post.authorId === userId) {
      const content = String(body.content || "").trim();
      if (!content) throw new HttpError("invalidInput", 400);
      await db.socialPost.update({ where: { id: postId }, data: { content } });
    }

    return { ok: true };
  });
}

export async function DELETE(_request, context) {
  return protectedJson(async (userId) => {
    const { postId } = await context.params;
    const db = getPrisma();
    const deleted = await db.socialPost.deleteMany({ where: { id: postId, authorId: userId } });
    if (deleted.count === 0) throw new HttpError("notFound", 404);
    return { deleted: true };
  });
}
