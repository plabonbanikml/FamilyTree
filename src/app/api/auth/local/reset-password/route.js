import { HttpError } from "@/lib/httpError";
import { readJsonObject } from "@/lib/protectedApi";
import { resetPasswordWithLocalFactor } from "@/features/auth/server/localSecurity";

export async function POST(request) {
  try {
    const body = await readJsonObject(request, 4_000);
    const result = await resetPasswordWithLocalFactor({
      email: body.email,
      recoveryCode: body.recoveryCode,
      totpCode: body.totpCode,
      newPassword: body.newPassword,
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Local password reset error", error);
    return Response.json({ error: "serverError" }, { status: 500 });
  }
}
