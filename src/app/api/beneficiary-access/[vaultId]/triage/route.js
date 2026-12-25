import { getPrisma } from "@/lib/prisma";
import { protectedJson, readJson } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import { isActiveSpaceMember } from "@/lib/activeSpaces";

export async function PATCH(request, context) {
  return protectedJson(async (userId) => {
    const { vaultId } = await context.params;
    const body = await readJson(request, 4_000);
    const steps = Array.isArray(body.completedSteps)
      ? body.completedSteps.map((s) => String(s).slice(0, 64)).slice(0, 50)
      : [];

    const db = getPrisma();
    const role = await db.vaultRoleAssignment.findUnique({
      where: { vaultId_userId: { vaultId, userId } },
      include: { vault: { select: { spaceId: true } } },
    });
    if (
      !role ||
      role.role !== "BENEFICIARY" ||
      role.acceptanceStatus !== "ACCEPTED"
    ) {
      throw new HttpError("notFound", 404);
    }
    if (!(await isActiveSpaceMember(db, role.vault.spaceId, userId))) {
      throw new HttpError("forbidden", 403);
    }
    await db.vaultRoleAssignment.update({
      where: { id: role.id },
      data: { triageCompletedJson: steps },
    });
    return { ok: true, completedSteps: steps };
  });
}
