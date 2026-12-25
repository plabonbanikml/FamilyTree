import { readFile } from "node:fs/promises";
import { getCurrentUserId } from "@/features/auth/server/currentUser";
import { getPrisma } from "@/lib/prisma";
import { protectedJson } from "@/lib/protectedApi";
import {
  deleteVaultItemAttachment,
  isActiveSpaceMember,
  resolveSafeVaultFilePath,
} from "@/features/death-vault/server";

export async function GET(_request, context) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { attachmentId } = await context.params;
  const db = getPrisma();
  const attachment = await db.vaultAttachment.findUnique({
    where: { id: attachmentId },
    include: {
      item: {
        include: {
          recipients: true,
          vault: { include: { releaseCase: true, roles: true } },
        },
      },
    },
  });
  if (!attachment) return Response.json({ error: "notFound" }, { status: 404 });

  const { item } = attachment;
  const { vault } = item;
  const isOwner = vault.ownerUserId === userId;
  let allowed = isOwner;

  if (!allowed) {
    const role = vault.roles.find(
      (r) =>
        r.userId === userId &&
        r.role === "BENEFICIARY" &&
        r.acceptanceStatus === "ACCEPTED"
    );
    const active = await isActiveSpaceMember(db, vault.spaceId, userId);
    const isRecipient = item.recipients.some((r) => r.beneficiaryUserId === userId);
    const keyOk = !vault.requireAccessKey || Boolean(role?.accessKeyVerifiedAt);
    const status = vault.releaseCase?.status || "ACTIVE";
    const isReleased = status === "RELEASED" && !vault.releaseCase?.disputedAt;
    const ruleOk =
      Boolean(item.manualReleasedAt) ||
      (isReleased &&
        item.releaseRule !== "NEVER" &&
        (item.releaseRule !== "DATE" ||
          Boolean(item.releaseDate && new Date() >= item.releaseDate)) &&
        (item.releaseRule !== "MANUAL" || Boolean(item.manualReleasedAt)));
    allowed = Boolean(role && active && isRecipient && keyOk && ruleOk);
  }

  if (!allowed) return Response.json({ error: "forbidden" }, { status: 403 });

  try {
    const bytes = await readFile(resolveSafeVaultFilePath(attachment.storageKey));
    const safeName = attachment.originalName.replace(/["\r\n]/g, "_");
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return Response.json({ error: "notFound" }, { status: 404 });
  }
}

export async function DELETE(_request, context) {
  return protectedJson(async (userId) => {
    const { attachmentId } = await context.params;
    return deleteVaultItemAttachment(userId, attachmentId);
  });
}
