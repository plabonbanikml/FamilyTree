import { HttpError } from "@/lib/httpError";
import { readJsonObject } from "@/lib/protectedApi";
import { performLocalLogin } from "@/features/auth/server/localLogin";

export async function POST(request) {
  let body;
  try {
    body = await readJsonObject(request, 4_000);
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "invalidInput" }, { status: 400 });
  }

  return performLocalLogin(request, body);
}
