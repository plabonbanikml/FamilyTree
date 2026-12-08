import "server-only";
import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { HttpError } from "@/lib/httpError";

export async function protectedJson(action) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });
  try {
    return Response.json(await action(userId), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
    if (["P2002", "P2034"].includes(error?.code)) return Response.json({ error: "conflict" }, { status: 409 });
    console.error("Family API error", error);
    return Response.json({ error: "serverError" }, { status: 500 });
  }
}

export async function readJson(request, maxLength = 10_000) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > maxLength) throw new HttpError("invalidInput", 400);
  let text;
  try { text = await request.text(); }
  catch { throw new HttpError("invalidInput", 400); }
  if (text.length > maxLength) throw new HttpError("invalidInput", 400);
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid");
    return value;
  } catch { throw new HttpError("invalidInput", 400); }
}
