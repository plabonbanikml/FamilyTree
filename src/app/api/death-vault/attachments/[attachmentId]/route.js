import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { HttpError } from "@/lib/httpError";
import { protectedJson } from "@/lib/protectedApi";
import {
  deleteVaultItemAttachment,
  getAuthorizedVaultAttachmentFile,
} from "@/features/death-vault/server";

export async function GET(_request, context) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { attachmentId } = await context.params;
  try {
    const { bytes, mimeType, safeName } = await getAuthorizedVaultAttachmentFile(
      userId,
      attachmentId
    );
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `attachment; filename="${safeName}"`,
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

export async function DELETE(_request, context) {
  return protectedJson(async (userId) => {
    const { attachmentId } = await context.params;
    return deleteVaultItemAttachment(userId, attachmentId);
  });
}
