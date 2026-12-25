import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { HttpError } from "@/lib/httpError";
import { getAuthorizedMemorialMediaFile } from "@/features/memorial/server";

export async function GET(request, context) {
  const userId = await getCurrentUserId();
  const { mediaId } = await context.params;
  const inviteToken = new URL(request.url).searchParams.get("invite");

  try {
    const { bytes, mimeType } = await getAuthorizedMemorialMediaFile(
      userId,
      mediaId,
      inviteToken
    );
    return new Response(bytes, {
      headers: {
        "Content-Type": mimeType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "notFound" }, { status: 404 });
  }
}
