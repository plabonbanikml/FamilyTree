import { readFile } from "node:fs/promises";
import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { getPrisma } from "@/lib/prisma";
import {
  isActiveSpaceMember,
  resolveSafeVaultFilePath,
} from "@/features/death-vault/server";

export async function GET(_request, context) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { caseId } = await context.params;
  const db = getPrisma();
  const rc = await db.vaultReleaseCase.findUnique({
    where: { id: caseId },
    include: { vault: { include: { roles: true } } },
  });
  if (!rc || !rc.evidenceStorageKey) {
    return Response.json({ error: "notFound" }, { status: 404 });
  }

  const isOwner = rc.vault.ownerUserId === userId;
  const isReporter = rc.reporterUserId === userId;
  const isVerifier =
    rc.vault.roles.some(
      (r) =>
        r.userId === userId &&
        r.role === "TRUSTED_VERIFIER" &&
        r.acceptanceStatus === "ACCEPTED"
    ) && (await isActiveSpaceMember(db, rc.vault.spaceId, userId));

  if (!isOwner && !isReporter && !isVerifier) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  try {
    const bytes = await readFile(resolveSafeVaultFilePath(rc.evidenceStorageKey));
    const safeName = String(rc.evidenceName || "evidence").replace(/["\r\n]/g, "_");
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json({ error: "notFound" }, { status: 404 });
  }
}
