import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { getPrisma } from "@/lib/prisma";
import {
  MEMORIAL_MEDIA_STORAGE_DIR,
} from "@/features/memorial/server/media";

export async function GET(request, context) {
  const userId = await getCurrentUserId();
  const { mediaId } = await context.params;
  const db = getPrisma();
  const media = await db.memorialMedia.findUnique({
    where: { id: mediaId },
    include: {
      entry: {
        include: {
          profile: {
            include: {
              passingReport: true,
            },
          },
        },
      },
    },
  });
  if (!media) return Response.json({ error: "notFound" }, { status: 404 });

  const profile = media.entry.profile;
  const isOwner = userId === profile.ownerUserId;
  let allowed = isOwner;
  if (!allowed && profile.stage === "PUBLISHED" && profile.publishMemorial) {
    if (profile.audience === "PUBLIC") allowed = true;
    if (profile.audience === "FAMILY" && userId) {
      const membership = await db.membership.findUnique({
        where: { spaceId_userId: { spaceId: profile.spaceId, userId } },
        select: { status: true },
      });
      allowed = membership?.status === "ACTIVE";
    }
    if (profile.audience === "INVITE") {
      const inviteToken = new URL(request.url).searchParams.get("invite");
      if (inviteToken && inviteToken === profile.inviteToken) {
        allowed = true;
      } else if (userId) {
        const membership = await db.membership.findUnique({
          where: { spaceId_userId: { spaceId: profile.spaceId, userId } },
          select: { status: true },
        });
        allowed = membership?.status === "ACTIVE";
      }
    }
  }
  if (!allowed) return Response.json({ error: "forbidden" }, { status: 403 });

  try {
    const bytes = await readFile(
      join(MEMORIAL_MEDIA_STORAGE_DIR, media.storageKey)
    );
    return new Response(bytes, {
      headers: {
        "Content-Type": media.mimeType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json({ error: "notFound" }, { status: 404 });
  }
}
