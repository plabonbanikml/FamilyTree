import "server-only";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";
import { resolveVisibleUserAvatar } from "@/lib/avatarUrl";

const AUTHOR_SELECT = {
  id: true,
  displayName: true,
  image: true,
  profile: {
    select: { verifiedTier: true, trustPoints: true, visibleToFamily: true },
  },
  profileImages: {
    where: { kind: "avatar" },
    select: { kind: true, updatedAt: true },
  },
};

const COMMENT_AUTHOR_SELECT = {
  id: true,
  displayName: true,
  image: true,
  profile: { select: { visibleToFamily: true } },
  profileImages: {
    where: { kind: "avatar" },
    select: { kind: true, updatedAt: true },
  },
};

function serializePost(post, currentUserId) {
  const name = post.author?.displayName || "Family member";
  return {
    id: post.id,
    spaceId: post.spaceId,
    authorId: post.authorId,
    authorName: name,
    authorAvatar: resolveVisibleUserAvatar(post.author, currentUserId),
    authorInitials: name.trim().split(/\s+/).map((s) => s[0]).slice(0, 2).join("").toUpperCase(),
    authorBadge: post.author?.profile?.verifiedTier || "none",
    authorTrustPoints: post.author?.profile?.trustPoints ?? 30,
    content: post.content,
    imageUrl: post.imageUrl || null,
    category: post.category,
    visibility: post.visibility,
    sharedToProfile: post.sharedToProfile,
    sharedFromPostId: post.sharedFromPostId || null,
    createdAt: post.createdAt.toISOString(),
    likeCount: post.reactions.length,
    likedByMe: post.reactions.some((r) => r.userId === currentUserId),
    comments: post.comments.map((c) => ({
      id: c.id,
      authorId: c.authorId,
      authorName: c.author?.displayName || "Family member",
      authorAvatar: resolveVisibleUserAvatar(c.author, currentUserId),
      text: c.text,
      createdAt: c.createdAt.toISOString(),
    })),
  };
}

export async function listSocialFeed(userId) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) return { posts: [], currentUserId: userId };

  const posts = await db.socialPost.findMany({
    where: { spaceId: { in: spaceIds } },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: {
      author: { select: AUTHOR_SELECT },
      reactions: { select: { userId: true, kind: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: COMMENT_AUTHOR_SELECT } },
      },
    },
  });
  const acceptedFriendIds = new Set(
    (
      await db.friendConnection.findMany({
        where: {
          status: "ACCEPTED",
          OR: [{ requesterId: userId }, { addresseeId: userId }],
        },
        select: { requesterId: true, addresseeId: true },
      })
    ).map((connection) =>
      connection.requesterId === userId
        ? connection.addresseeId
        : connection.requesterId
    )
  );
  const visiblePosts = posts.filter((post) => {
    if (post.authorId === userId) return true;
    if (post.visibility === "family") return true;
    if (post.visibility === "profile") {
      return acceptedFriendIds.has(post.authorId);
    }
    if (post.visibility === "public") return true;
    return false;
  });
  return {
    currentUserId: userId,
    posts: visiblePosts.map((p) => serializePost(p, userId)),
  };
}

export async function createSocialPost(userId, body) {
  const db = getPrisma();
  const spaceIds = await getActiveSpaceIds(db, userId);
  if (!spaceIds.length) throw new HttpError("noSpace", 400);
  const content = String(body.content || "").trim();
  if (!content) throw new HttpError("invalidInput", 400);
  const visibility = ["family", "profile", "public"].includes(
    String(body.visibility || "family")
  )
    ? String(body.visibility)
    : "family";
  if (body.sharedFromPostId) {
    const source = await db.socialPost.findFirst({
      where: {
        id: String(body.sharedFromPostId).slice(0, 36),
        spaceId: { in: spaceIds },
      },
      select: { id: true, authorId: true, visibility: true },
    });
    if (!source) throw new HttpError("notFound", 404);
    if (source.authorId !== userId && source.visibility !== "public") {
      throw new HttpError("forbidden", 403);
    }
  }

  const created = await db.socialPost.create({
    data: {
      spaceId: spaceIds[0],
      authorId: userId,
      content,
      imageUrl: body.imageUrl ? String(body.imageUrl) : null,
      category: String(body.category || "family").slice(0, 32),
      visibility,
      sharedToProfile: Boolean(body.sharedToProfile),
      sharedFromPostId: body.sharedFromPostId ? String(body.sharedFromPostId).slice(0, 36) : null,
    },
    include: {
      author: { select: AUTHOR_SELECT },
      reactions: { select: { userId: true, kind: true } },
      comments: { include: { author: { select: COMMENT_AUTHOR_SELECT } } },
    },
  });
  return { post: serializePost(created, userId) };
}

export async function mutateSocialPost(userId, postId, body) {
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
}

export async function deleteSocialPost(userId, postId) {
  const db = getPrisma();
  const deleted = await db.socialPost.deleteMany({ where: { id: postId, authorId: userId } });
  if (deleted.count === 0) throw new HttpError("notFound", 404);
  return { deleted: true };
}
