"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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

  const closePeerConnection = useCallback((remoteUserId) => {
    const pc = pcMapRef.current.get(remoteUserId);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      try {
        pc.close();
      } catch {
        // Ignore close races
      }
      pcMapRef.current.delete(remoteUserId);
    }
    pendingIceRef.current.delete(remoteUserId);
    setRemoteStreams((prev) => {
      if (!(remoteUserId in prev)) return prev;
      const next = { ...prev };
      delete next[remoteUserId];
      return next;
    });
  }, []);

  const ensurePeerConnection = useCallback(
    (remoteUserId) => {
      const existing = pcMapRef.current.get(remoteUserId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({
        iceServers: iceServersRef.current,
      });

      const stream = localStreamRef.current;
      if (stream) {
        for (const track of stream.getTracks()) {
          pc.addTrack(track, stream);
        }
      }

      pc.onicecandidate = (event) => {
        if (!event.candidate || !joinedRef.current) return;
        postCallAction({
          action: "signal",
          toUserId: remoteUserId,
          kind: "ice",
          payload: event.candidate.toJSON
            ? event.candidate.toJSON()
            : event.candidate,
        }).catch(() => {});
      };

      pc.ontrack = (event) => {
        const [streamFromTrack] = event.streams || [];
        if (streamFromTrack) {
          setRemoteStreams((prev) => ({
            ...prev,
            [remoteUserId]: streamFromTrack,
          }));
        }
      };

      pc.onconnectionstatechange = () => {
        if (
          pc.connectionState === "closed" ||
          pc.connectionState === "failed"
        ) {
          closePeerConnection(remoteUserId);
        }
      };

      pcMapRef.current.set(remoteUserId, pc);
      return pc;
    },
    [closePeerConnection, postCallAction]
  );

  const flushPendingIce = useCallback(async (remoteUserId, pc) => {
    const queued = pendingIceRef.current.get(remoteUserId);
    if (!queued?.length) return;
    pendingIceRef.current.delete(remoteUserId);
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale ICE candidates
      }
    }
  }, []);

  const handleSignal = useCallback(
    async (signal) => {
      const remoteUserId = signal.fromUserId;
      if (!remoteUserId || remoteUserId === myUserId) return;

      if (signal.kind === "bye") {
        closePeerConnection(remoteUserId);
        return;
      }

      if (signal.kind === "offer") {
        const pc = ensurePeerConnection(remoteUserId);
        await pc.setRemoteDescription(new RTCSessionDescription(signal.payload));
        await flushPendingIce(remoteUserId, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await postCallAction({
          action: "signal",
          toUserId: remoteUserId,
          kind: "answer",
          payload: { type: answer.type, sdp: answer.sdp },
        });
        return;
      }

      if (signal.kind === "answer") {
        const pc = pcMapRef.current.get(remoteUserId);
        if (!pc) return;
        await pc.setRemoteDescription(new RTCSessionDescription(signal.payload));
        await flushPendingIce(remoteUserId, pc);
        return;
      }

      if (signal.kind === "ice") {
        const pc = pcMapRef.current.get(remoteUserId);
        if (!pc || !pc.remoteDescription) {
          const queue = pendingIceRef.current.get(remoteUserId) || [];
          queue.push(signal.payload);
          pendingIceRef.current.set(remoteUserId, queue);
          return;
        }
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal.payload));
        } catch {
          // Ignore malformed/stale candidates
        }
      }
    },
    [closePeerConnection, ensurePeerConnection, flushPendingIce, myUserId, postCallAction]
  );

  const syncPeers = useCallback(
    async (activePeers) => {
      setPeers(activePeers);
      const activeIds = new Set(activePeers.map((p) => p.userId));
      for (const existingId of Array.from(pcMapRef.current.keys())) {
        if (!activeIds.has(existingId)) {
          closePeerConnection(existingId);
        }
      }
      if (!myUserId || !joinedRef.current) return;

      for (const peer of activePeers) {
        if (peer.userId === myUserId) continue;
        if (pcMapRef.current.has(peer.userId)) continue;
        // Deterministic offerer avoids glare between two peers joining simultaneously.
        if (myUserId < peer.userId) {
          const pc = ensurePeerConnection(peer.userId);
          try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await postCallAction({
              action: "signal",
              toUserId: peer.userId,
              kind: "offer",
              payload: { type: offer.type, sdp: offer.sdp },
            });
          } catch {
            closePeerConnection(peer.userId);
          }
        }
      }
    },
    [closePeerConnection, ensurePeerConnection, myUserId, postCallAction]
  );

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
    for (const peerId of Array.from(pcMapRef.current.keys())) {
      closePeerConnection(peerId);
    }
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        track.stop();
      }
      localStreamRef.current = null;
    }
    setLocalStream(null);
    joinedRef.current = false;
    setJoined(false);
  }, [closePeerConnection, stopTimers]);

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
            await handleSignal(sig);
          }
        }
        if (Array.isArray(data?.peers)) {
          await syncPeers(data.peers);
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
  }, [callEndpoint, handleSignal, postCallAction, stopTimers, syncPeers]);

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
          await syncPeers(data.peers);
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
    [callEndpoint, myUserId, postCallAction, startPollAndHeartbeat, syncPeers, teardownLocal]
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
