import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/features/auth/server/auth";
import { getPrisma } from "@/lib/prisma";
import { verifySecondFactor } from "@/features/auth/server/localSecurity";

const handler = toNextJsHandler(auth);

export const GET = handler.GET;

export async function POST(request) {
  const url = new URL(request.url);
  if (url.pathname.endsWith("/sign-in/email")) {
    let email = "";
    try {
      const cloned = request.clone();
      const body = await cloned.json();
      email = String(body?.email || "").trim().toLowerCase();
    } catch {
      return handler.POST(request);
    }

    if (email) {
      const user = await getPrisma().user.findUnique({
        where: { email },
        select: {
          id: true,
          totp: { select: { enabled: true } },
        },
      });
      if (user?.totp?.enabled) {
        const totpCode = request.headers.get("x-totp-code") || "";
        const recoveryCode = request.headers.get("x-recovery-code") || "";
        if (!totpCode && !recoveryCode) {
          return Response.json(
            { code: "TOTP_REQUIRED", message: "Two-factor code required." },
            { status: 403 }
          );
        }
        const check = await verifySecondFactor(user.id, {
          totpCode,
          recoveryCode,
        });
        if (!check.valid) {
          return Response.json(
            { code: "INVALID_TOTP", message: "Invalid second-factor code." },
            { status: 403 }
          );
        }
      }
    }
  }
  return handler.POST(request);
}
