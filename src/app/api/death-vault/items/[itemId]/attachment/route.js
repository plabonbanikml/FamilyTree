import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { HttpError } from "@/lib/httpError";
import { addVaultItemAttachment } from "@/features/death-vault/server";

export async function POST(request, context) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  try {
    const { itemId } = await context.params;
    const formData = await request.formData();
    const file = formData.get("file");
    const attachment = await addVaultItemAttachment(userId, itemId, file);
    return Response.json({ attachment }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "serverError" }, { status: 500 });
  }
}
