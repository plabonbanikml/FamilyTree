import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { HttpError } from "@/lib/httpError";
import { getAuthorizedVaultEvidenceFile } from "@/features/death-vault/server";

export async function GET(_request, context) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { caseId } = await context.params;
  try {
    const { bytes, safeName } = await getAuthorizedVaultEvidenceFile(userId, caseId);
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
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
