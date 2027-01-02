import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { getProfileImage, saveProfileImage, deleteProfileImage } from "@/features/profile/server";
import { HttpError } from "@/lib/httpError";
import { protectedJson } from "@/lib/protectedApi";

const NO_STORE = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(request, { params }) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  try {
    const { kind } = await params;
    const paramsUrl = new URL(request.url).searchParams;
    const personId = paramsUrl.get("personId");
    const targetUserId = paramsUrl.get("userId");
    const image = await getProfileImage(userId, kind, personId, targetUserId);
    return new Response(image.data, { headers: { ...NO_STORE, "Content-Type": image.contentType } });
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status, headers: NO_STORE });
    console.error("Profile image read failed", error);
    return Response.json({ error: "serverError" }, { status: 500, headers: NO_STORE });
  }
}

export async function PUT(request, { params }) {
  return protectedJson(async (userId) => {
    const { kind } = await params;
    const limit = kind === "avatar" ? 2_000_000 : 4_000_000;
    if (!["avatar", "cover"].includes(kind)) throw new HttpError("notFound", 404);
    if (Number(request.headers.get("content-length") || 0) > limit || !request.body) throw new HttpError("invalidImage");
    const chunks = [];
    let total = 0;
    for await (const chunk of request.body) {
      total += chunk.length;
      if (total > limit) throw new HttpError("invalidImage");
      chunks.push(chunk);
    }
    const type = request.headers.get("content-type")?.toLowerCase();
    return saveProfileImage(userId, kind, type, Buffer.concat(chunks));
  });
}

export async function DELETE(_request, { params }) {
  return protectedJson(async (userId) => deleteProfileImage(userId, (await params).kind));
}
