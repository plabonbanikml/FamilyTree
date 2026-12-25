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
  return readJsonObject(request, maxLength);
}

export async function readJsonObject(request, maxLength = 10_000) {
  if (!Number.isSafeInteger(maxLength) || maxLength < 1) {
    throw new HttpError("invalidInput", 400);
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength.trim())) {
      throw new HttpError("invalidContentLength", 411);
    }
    const declaredLength = Number(contentLength);
    if (!Number.isSafeInteger(declaredLength) || declaredLength > maxLength) {
      throw new HttpError("payloadTooLarge", 413);
    }
  }

  let buffer;
  if (request.body && typeof request.body.getReader === "function") {
    const reader = request.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > maxLength) {
          await reader.cancel().catch(() => {});
          throw new HttpError("payloadTooLarge", 413);
        }
        chunks.push(value);
      }
    } catch (error) {
      if (error instanceof HttpError) throw error;
      throw new HttpError("invalidInput", 400);
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    buffer = merged.buffer;
  } else {
    try {
      buffer = await request.arrayBuffer();
    } catch {
      throw new HttpError("invalidInput", 400);
    }
    if (buffer.byteLength > maxLength) {
      throw new HttpError("payloadTooLarge", 413);
    }
  }

  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    throw new HttpError("invalidJson", 400);
  }
  if (text.length > maxLength) {
    throw new HttpError("payloadTooLarge", 413);
  }

  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("invalid");
    }
    return value;
  } catch {
    throw new HttpError("invalidJson", 400);
  }
}
