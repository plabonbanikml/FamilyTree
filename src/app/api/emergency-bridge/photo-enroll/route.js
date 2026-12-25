import { protectedJson, readJsonObject } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import {
  deleteBridgeReferencePhoto,
  enrollBridgeReferencePhoto,
} from "@/features/emergency-bridge/server/localPhotoId";

export async function POST(request) {
  return protectedJson(async (userId) => {
    let formData;
    try {
      formData = await request.formData();
    } catch {
      throw new HttpError("invalidInput", 400);
    }
    const cardId = String(formData.get("cardId") || "").trim();
    const file = formData.get("photo");
    if (!cardId || !file || typeof file.arrayBuffer !== "function") {
      throw new HttpError("invalidInput", 400);
    }
    if (typeof file.size === "number" && file.size > 8 * 1024 * 1024) {
      throw new HttpError("fileTooLarge", 400);
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    return enrollBridgeReferencePhoto(userId, cardId, buffer);
  });
}

export async function DELETE(request) {
  return protectedJson(async (userId) => {
    const url = new URL(request.url);
    let cardId = url.searchParams.get("cardId") || "";
    if (!cardId) {
      const body = await readJsonObject(request, 2_000).catch(() => ({}));
      cardId = String(body.cardId || "");
    }
    return deleteBridgeReferencePhoto(userId, cardId);
  });
}
