import { HttpError } from "@/lib/httpError";
import { readJsonObject } from "@/lib/protectedApi";
import { getPublicBridgeCard } from "@/features/emergency-bridge/server/cards";
import { logPublicBridgeScan } from "@/features/emergency-bridge/server/dispatch";

export async function GET(_request, context) {
  const { token } = await context.params;
  const card = await getPublicBridgeCard(token);
  if (!card) {
    return Response.json({ error: "notFound" }, { status: 404 });
  }
  return Response.json(card);
}

export async function POST(request, context) {
  const { token } = await context.params;
  let body = {};
  try {
    body = await readJsonObject(request, 8_000);
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "invalidInput" }, { status: 400 });
  }
  const { status, payload } = await logPublicBridgeScan(token, body);
  return Response.json(payload, { status });
}
