"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createWebRtcPeerManager } from "@/features/messaging/hooks/webrtcPeerManager";

const POLL_INTERVAL_MS = 1500;
const HEARTBEAT_INTERVAL_MS = 8000;

export function useWebRtcRoom({ roomId, myUserId }) {
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [peers, setPeers] = useState([]);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [localStream, setLocalStream] = useState(null);
  const [iceStatus, setIceStatus] = useState({
    stunConfigured: false,
    turnConfigured: false,
    ttlSeconds: null,
  });

  const localStreamRef = useRef(null);
  const pcMapRef = useRef(new Map());
  const pendingIceRef = useRef(new Map());
  const iceServersRef = useRef([]);
  const joinedRef = useRef(false);
  const audioRef = useRef(true);
  const videoRef = useRef(false);
  const pollTimerRef = useRef(null);
  const heartbeatTimerRef = useRef(null);

  const callEndpoint = roomId ? `/api/messages/rooms/${encodeURIComponent(roomId)}/call` : null;

  const postCallAction = useCallback(
    async (payload) => {
      if (!callEndpoint) return null;
      const response = await fetch(callEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        throw new Error(`rtc_${response.status}`);
      }
      return response.json();
    },
    [callEndpoint]
  );

  const peerManagerRef = useRef(null);

  useEffect(() => {
    peerManagerRef.current = createWebRtcPeerManager({
      myUserId,
      localStreamRef,
      pcMapRef,
      pendingIceRef,
      iceServersRef,
      joinedRef,
      postCallAction,
      setRemoteStreams,
      setPeers,
    });
  }, [myUserId, postCallAction]);

  const stopTimers = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
  }, []);

  const teardownLocal = useCallback(() => {
    stopTimers();
    peerManagerRef.current?.teardownMediaAndPeers();
    setLocalStream(null);
    joinedRef.current = false;
    setJoined(false);
  }, [stopTimers]);

  const leave = useCallback(async () => {
    const wasJoined = joinedRef.current;
    const targetPeerIds = Array.from(pcMapRef.current.keys());
    if (wasJoined && callEndpoint) {
      await Promise.allSettled(
        targetPeerIds.map((toUserId) =>
          postCallAction({
            action: "signal",
            toUserId,
            kind: "bye",
            payload: { reason: "left" },
          })
        )
      );
      await postCallAction({ action: "leave" }).catch(() => {});
    }
    teardownLocal();
  }, [callEndpoint, postCallAction, teardownLocal]);

  const startPollAndHeartbeat = useCallback(() => {
    stopTimers();
    pollTimerRef.current = setInterval(async () => {
      if (!joinedRef.current || !callEndpoint) return;
      try {
        const res = await fetch(callEndpoint, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.iceServers)) {
          iceServersRef.current = data.iceServers;
        }
        if (data?.iceStatus) setIceStatus(data.iceStatus);
        if (Array.isArray(data?.signals)) {
          for (const sig of data.signals) {
            await peerManagerRef.current?.handleSignal(sig);
          }
        }
        if (Array.isArray(data?.peers)) {
          await peerManagerRef.current?.syncPeers(data.peers);
        }
      } catch {
        // Transient poll error; retry on next tick
      }
    }, POLL_INTERVAL_MS);

    heartbeatTimerRef.current = setInterval(() => {
      if (!joinedRef.current || !callEndpoint) return;
      postCallAction({
        action: "heartbeat",
        audioEnabled: audioRef.current,
        videoEnabled: videoRef.current,
      }).catch(() => {});
    }, HEARTBEAT_INTERVAL_MS);
  }, [callEndpoint, postCallAction, stopTimers]);

  const join = useCallback(
    async ({ withVideo = false } = {}) => {
      if (!callEndpoint || !myUserId || joinedRef.current) return;
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof RTCPeerConnection === "undefined"
      ) {
        setErrorKey("living.rooms.webrtcUnsupported");
        return;
      }
      setJoining(true);
      setErrorKey(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: withVideo,
        });
        localStreamRef.current = stream;
        setLocalStream(stream);
        audioRef.current = true;
        videoRef.current = withVideo;
        setAudioEnabled(true);
        setVideoEnabled(withVideo);

        const data = await postCallAction({
          action: "join",
          audioEnabled: true,
          videoEnabled: withVideo,
        });
        joinedRef.current = true;
        setJoined(true);
        if (Array.isArray(data?.iceServers)) {
          iceServersRef.current = data.iceServers;
        }
        if (data?.iceStatus) setIceStatus(data.iceStatus);
        if (Array.isArray(data?.peers)) {
          await peerManagerRef.current?.syncPeers(data.peers);
        }
        startPollAndHeartbeat();
      } catch (err) {
        teardownLocal();
        const denied =
          err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError";
        setErrorKey(
          denied ? "living.rooms.mediaPermissionDenied" : "living.rooms.callJoinFailed"
        );
      } finally {
        setJoining(false);
      }
    },
    [callEndpoint, myUserId, postCallAction, startPollAndHeartbeat, teardownLocal]
  );

  const toggleAudio = useCallback(() => {
    const next = !audioRef.current;
    audioRef.current = next;
    setAudioEnabled(next);
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getAudioTracks()) {
        track.enabled = next;
      }
    }
    if (joinedRef.current) {
      postCallAction({ action: "heartbeat", audioEnabled: next }).catch(() => {});
    }
  }, [postCallAction]);

  const toggleVideo = useCallback(async () => {
    const next = !videoRef.current;
    if (next && localStreamRef.current) {
      const existingVideo = localStreamRef.current.getVideoTracks();
      if (existingVideo.length === 0 && navigator.mediaDevices?.getUserMedia) {
        try {
          const cam = await navigator.mediaDevices.getUserMedia({ video: true });
          const [videoTrack] = cam.getVideoTracks();
          if (videoTrack) {
            localStreamRef.current.addTrack(videoTrack);
            for (const pc of pcMapRef.current.values()) {
              pc.addTrack(videoTrack, localStreamRef.current);
            }
          }
        } catch {
          setErrorKey("living.rooms.mediaPermissionDenied");
          return;
        }
      } else {
        for (const track of existingVideo) track.enabled = true;
      }
    } else if (localStreamRef.current) {
      for (const track of localStreamRef.current.getVideoTracks()) {
        track.enabled = false;
      }
    }
    videoRef.current = next;
    setVideoEnabled(next);
    if (joinedRef.current) {
      postCallAction({ action: "heartbeat", videoEnabled: next }).catch(() => {});
    }
  }, [postCallAction]);

  // Passive peer snapshot when not yet joined
  useEffect(() => {
    if (!callEndpoint || joined) return undefined;
    let alive = true;
    fetch(callEndpoint, { cache: "no-store" })
      .then(async (res) => {
        if (!alive || !res.ok) return;
        const data = await res.json();
        if (data?.iceStatus) setIceStatus(data.iceStatus);
        if (Array.isArray(data?.peers)) setPeers(data.peers);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [callEndpoint, joined]);

  useEffect(() => {
    return () => {
      if (joinedRef.current && callEndpoint) {
        fetch(callEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "leave" }),
          keepalive: true,
        }).catch(() => {});
      }
      teardownLocal();
    };
  }, [callEndpoint, teardownLocal]);

  return {
    joined,
    joining,
    errorKey,
    audioEnabled,
    videoEnabled,
    peers,
    remoteStreams,
    localStream,
    iceStatus,
    join,
    leave,
    toggleAudio,
    toggleVideo,
  };
}
