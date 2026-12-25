import { protectedJson, readJsonObject } from "@/lib/protectedApi";
import { HttpError } from "@/lib/httpError";
import {
  heartbeatRoomCall,
  joinRoomCall,
  leaveRoomCall,
  pollRoomCall,
  sendRoomSignal,
} from "@/features/messaging/server/webrtc";

export async function GET(_request, context) {
  const { roomId } = await context.params;
  return protectedJson((userId) => pollRoomCall(userId, roomId));
}

export async function POST(request, context) {
  const { roomId } = await context.params;
  return protectedJson(async (userId) => {
    const body = await readJsonObject(request, 64_000);
    const action = String(body.action || "").trim().toLowerCase();

    if (action === "join") {
      return joinRoomCall(userId, roomId, {
        audioEnabled: body.audioEnabled !== false,
        videoEnabled: body.videoEnabled === true,
      });
    }
    if (action === "heartbeat") {
      return heartbeatRoomCall(userId, roomId, {
        audioEnabled:
          typeof body.audioEnabled === "boolean" ? body.audioEnabled : undefined,
        videoEnabled:
          typeof body.videoEnabled === "boolean" ? body.videoEnabled : undefined,
      });
    }
    if (action === "signal") {
      return sendRoomSignal(userId, roomId, {
        toUserId: body.toUserId,
        kind: body.kind,
        payload: body.payload,
      });
    }
    if (action === "leave") {
      return leaveRoomCall(userId, roomId);
    }

    throw new HttpError("invalidInput", 400);
  });
}
