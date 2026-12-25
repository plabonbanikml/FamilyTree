import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { getActiveSpaceIds } from "@/lib/activeSpaces";

function serializePost(post, currentUserId) {
  const name = post.author?.displayName || "Family member";
  return {
    id: post.id,
    spaceId: post.spaceId,
    authorId: post.authorId,
    authorName: name,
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
      text: c.text,
      createdAt: c.createdAt.toISOString(),
    })),
  };
}

export async function GET() {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) return { posts: [], currentUserId: userId };

    const posts = await db.socialPost.findMany({
      where: { spaceId: { in: spaceIds } },
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        author: {
          select: {
            id: true,
            displayName: true,
            profile: { select: { verifiedTier: true, trustPoints: true } },
          },
        },
        reactions: { select: { userId: true, kind: true } },
        comments: {
          orderBy: { createdAt: "asc" },
          include: { author: { select: { id: true, displayName: true } } },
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
  });
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const db = getPrisma();
    const spaceIds = await getActiveSpaceIds(db, userId);
    if (!spaceIds.length) throw new HttpError("noSpace", 400);
    const body = await readJson(request, 2_000_000);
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
        author: {
          select: {
            id: true,
            displayName: true,
            profile: { select: { verifiedTier: true, trustPoints: true } },
          },
        },
        reactions: { select: { userId: true, kind: true } },
        comments: { include: { author: { select: { id: true, displayName: true } } } },
      },
    });
    return { post: serializePost(created, userId) };
  });
}
