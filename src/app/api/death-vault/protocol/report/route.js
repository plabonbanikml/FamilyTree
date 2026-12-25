import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { HttpError } from "@/lib/httpError";
import { submitPassingReport } from "@/features/death-vault/server";

export async function POST(request) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  try {
    const contentType = request.headers.get("content-type") || "";
    let vaultId = "";
    let file = null;
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      vaultId = String(formData.get("vaultId") || "").trim();
      const entry = formData.get("evidence");
      if (entry && typeof entry.arrayBuffer === "function" && entry.size > 0) {
        file = entry;
      }
    } else {
      const body = await request.json();
      vaultId = String(body?.vaultId || "").trim();
    }
    if (!vaultId) {
      return Response.json({ error: "invalidInput" }, { status: 400 });
    }
    const result = await submitPassingReport(userId, { vaultId, file });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "serverError" }, { status: 500 });
  }
}
