import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { HttpError } from "@/lib/httpError";
import { getPublishedMemorialView } from "@/features/memorial/server";

export async function GET(request, context) {
  const viewerUserId = await getCurrentUserId();
  const { profileId } = await context.params;
  const { searchParams } = new URL(request.url);
  const inviteToken = searchParams.get("invite") || null;

  try {
    const view = await getPublishedMemorialView(viewerUserId, profileId, inviteToken);
    return Response.json(view, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "serverError" }, { status: 500 });
  }
}
