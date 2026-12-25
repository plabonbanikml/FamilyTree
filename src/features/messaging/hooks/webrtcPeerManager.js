"use client";

export function createWebRtcPeerManager({
  myUserId,
  localStreamRef,
  pcMapRef,
  pendingIceRef,
  iceServersRef,
  joinedRef,
  postCallAction,
  setRemoteStreams,
  setPeers,
}) {
  function closePeerConnection(remoteUserId) {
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
  }

  function ensurePeerConnection(remoteUserId) {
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
  }

  async function flushPendingIce(remoteUserId, pc) {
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
  }

  async function handleSignal(signal) {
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
  }

  async function syncPeers(activePeers) {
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
  }

  function teardownMediaAndPeers() {
    for (const peerId of Array.from(pcMapRef.current.keys())) {
      closePeerConnection(peerId);
    }
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        track.stop();
      }
      localStreamRef.current = null;
    }
  }

  return {
    closePeerConnection,
    ensurePeerConnection,
    flushPendingIce,
    handleSignal,
    syncPeers,
    teardownMediaAndPeers,
  };
}
