import { NextResponse } from "next/server";
import { HttpError } from "@/lib/httpError";
import { readJsonObject } from "@/lib/protectedApi";
import { dispatchBridgeAlert } from "@/features/emergency-bridge/server/dispatch";

export async function POST(request) {
  let body;
  try {
    body = await readJsonObject(request, 8_000);
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { ok: false, error: "invalid_dispatch_payload" },
      { status: 400 }
    );
  }

  try {
    const { status, payload } = await dispatchBridgeAlert(body);
    return NextResponse.json(payload, { status });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: error.status }
      );
    }
    if (error?.code === "P2002") {
      return NextResponse.json(
        { ok: true, dispatch: { persisted: true, duplicate: true, deliveryMode: "idempotent_duplicate" } },
        { status: 200 }
      );
    }
    console.error("Emergency bridge dispatch error", error);
    return NextResponse.json(
      { ok: false, error: "invalid_dispatch_payload" },
      { status: 400 }
    );
  }
}
