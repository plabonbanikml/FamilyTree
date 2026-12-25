import { auth } from "@/features/auth/server/auth";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import { readJsonObject } from "@/lib/protectedApi";
import {
  verifyCredentialPassword,
  verifySecondFactor,
} from "@/features/auth/server/localSecurity";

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

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const totpCode = String(body.totpCode || "").trim();
  const recoveryCode = String(body.recoveryCode || "").trim();

  if (!email || !password) {
    return Response.json({ error: "invalidCredentials" }, { status: 401 });
  }

  try {
    const db = getPrisma();
    const user = await db.user.findUnique({
      where: { email },
      select: {
        id: true,
        totp: { select: { enabled: true } },
      },
    });

    if (user?.totp?.enabled) {
      // Verify password first so TOTP enrollment is never disclosed on wrong passwords.
      const passOk = await verifyCredentialPassword(user.id, password);
      if (!passOk) {
        return Response.json({ error: "invalidCredentials" }, { status: 401 });
      }
      if (!totpCode && !recoveryCode) {
        return Response.json(
          { requiresTotp: true },
          { status: 200, headers: { "Cache-Control": "no-store" } }
        );
      }
      const factor = await verifySecondFactor(user.id, {
        totpCode,
        recoveryCode,
      });
      if (!factor.valid) {
        return Response.json({ error: "invalidSecondFactor" }, { status: 401 });
      }
    }

    const authResponse = await auth.api.signInEmail({
      body: { email, password },
      headers: request.headers,
      asResponse: true,
    });
    if (!authResponse.ok) {
      return Response.json({ error: "invalidCredentials" }, { status: 401 });
    }
    const headers = new Headers({ "Cache-Control": "no-store" });
    const setCookies =
      typeof authResponse.headers.getSetCookie === "function"
        ? authResponse.headers.getSetCookie()
        : [];
    if (setCookies.length) {
      for (const cookie of setCookies) headers.append("set-cookie", cookie);
    } else {
      const single = authResponse.headers.get("set-cookie");
      if (single) headers.set("set-cookie", single);
    }
    const data = await authResponse.json().catch(() => ({ ok: true }));
    return Response.json({ ok: true, user: data?.user || null }, { headers });
  } catch (error) {
    console.error("Local login error", error);
    return Response.json({ error: "serverError" }, { status: 500 });
  }
}
