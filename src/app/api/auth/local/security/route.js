import { protectedJson, readJsonObject } from "@/lib/protectedApi";
import { getPrisma } from "@/lib/prisma";
import { HttpError } from "@/lib/httpError";
import {
  confirmTotpEnrollment,
  disableTotp,
  generateRecoveryCodes,
  getLocalSecurityStatus,
  startTotpEnrollment,
} from "@/features/auth/server/localSecurity";

export async function GET() {
  return protectedJson((userId) => getLocalSecurityStatus(userId));
}

export async function POST(request) {
  return protectedJson(async (userId) => {
    const body = await readJsonObject(request, 4_000);
    const action = String(body.action || "");

    if (action === "startTotp") {
      const user = await getPrisma().user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      if (!user) throw new HttpError("notFound", 404);
      return startTotpEnrollment(userId, user.email);
    }

    if (action === "confirmTotp") {
      return confirmTotpEnrollment(userId, body.code);
    }

    if (action === "disableTotp") {
      return disableTotp(userId, {
        password: body.password,
        totpCode: body.totpCode,
        recoveryCode: body.recoveryCode,
      });
    }

    if (action === "bootstrapRecoveryCodes") {
      return generateRecoveryCodes(userId, { onlyIfEmpty: true });
    }

    if (action === "regenerateRecoveryCodes") {
      return generateRecoveryCodes(userId, { onlyIfEmpty: false });
    }

    throw new HttpError("invalidInput", 400);
  });
}
