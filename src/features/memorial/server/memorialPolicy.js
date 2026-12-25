import "server-only";
import { HttpError } from "@/lib/httpError";
import { isActiveSpaceMember } from "@/lib/activeSpaces";

export { isActiveSpaceMember };

export async function assertMemorialAudience(db, profile, viewerUserId, inviteToken = null) {
  const isOwner = viewerUserId && profile.ownerUserId === viewerUserId;
  if (isOwner) return;
  if (profile.audience === "PUBLIC") return;
  if (profile.audience === "FAMILY") {
    if (!viewerUserId || !(await isActiveSpaceMember(db, profile.spaceId, viewerUserId))) {
      throw new HttpError("forbidden", 403);
    }
    return;
  }
  if (profile.audience === "INVITE") {
    const validToken = Boolean(inviteToken && profile.inviteToken === inviteToken);
    const isMember =
      viewerUserId &&
      (await isActiveSpaceMember(db, profile.spaceId, viewerUserId));
    if (!validToken && !isMember) {
      throw new HttpError("forbidden", 403);
    }
    return;
  }
  throw new HttpError("forbidden", 403);
}

export function assertMutableProfile(profile) {
  if (
    profile.stage === "VERIFYING" ||
    profile.stage === "COOLING" ||
    profile.stage === "PUBLISHED"
  ) {
    throw new HttpError("editLocked", 409);
  }
}

export async function closeMemorialMemberAccess(tx, spaceId, userId) {
  await tx.memorialVerifier.deleteMany({
    where: {
      userId,
      profile: { spaceId },
    },
  });
}
