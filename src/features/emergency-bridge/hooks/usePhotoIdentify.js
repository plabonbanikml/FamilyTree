"use client";

import { useEffect, useRef, useState } from "react";

export function usePhotoIdentify(t) {
  const prevUrlRef = useRef(null);

  const [cards, setCards] = useState([]);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoLabel, setPhotoLabel] = useState("");
  const [targetHintId, setTargetHintId] = useState(null);
  const [situation, setSituation] = useState("accident");
  const [locationNote, setLocationNote] = useState("");
  const [coords, setCoords] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [phase, setPhase] = useState("idle"); // idle | scanning | matched | blocked
  const [matchedCard, setMatchedCard] = useState(null);
  const [matchMeta, setMatchMeta] = useState(null);
  const [blockReason, setBlockReason] = useState(null);
  const [autoDispatch, setAutoDispatch] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/emergency-bridge", { cache: "no-store" })
      .then(async (res) => {
        if (!alive || !res.ok) return;
        const data = await res.json();
        if (Array.isArray(data?.cards)) setCards(data.cards);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  function captureGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setCoords(null);
      return Promise.resolve(null);
    }
    setGpsLoading(true);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyMeters: Math.round(pos.coords.accuracy || 18),
            label: `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`,
          };
          setCoords(next);
          setGpsLoading(false);
          resolve(next);
        },
        () => {
          setCoords(null);
          setGpsLoading(false);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 4000, maximumAge: 10000 }
      );
    });
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    const url = URL.createObjectURL(file);
    prevUrlRef.current = url;
    setPhotoUrl(url);
    setPhotoFile(file);
    setPhotoLabel(file.name);
    const optedIn = cards.find((c) => c.aiPhotoIdEnabled) || cards[0];
    setTargetHintId((curr) => curr || optedIn?.id || null);
    setPhase("idle");
    setMatchedCard(null);
    setAutoDispatch(null);
  }

  async function runIdentification() {
    if (!photoUrl || !photoFile || !targetHintId) return;
    setPhase("scanning");
    const activeCoords = await captureGps();
    try {
      const formData = new FormData();
      formData.append("cardId", targetHintId);
      formData.append("photo", photoFile);
      const response = await fetch("/api/emergency-bridge/photo-identify", {
        method: "POST",
        body: formData,
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.matched) {
        setMatchedCard(null);
        setMatchMeta(data || null);
        setBlockReason(data?.error || (!response.ok ? "service" : "no_match"));
        setAutoDispatch(null);
        setPhase("blocked");
        return;
      }
      const candidate = cards.find((card) => card.id === data.cardId);
      if (!candidate) {
        setMatchedCard(null);
        setMatchMeta(null);
        setBlockReason("no_match");
        setPhase("blocked");
        return;
      }
      setMatchedCard(candidate);
      setMatchMeta({
        similarity:
          typeof data.similarity === "number"
            ? data.similarity
            : (data.confidence ?? null),
        confidence: data.confidence ?? null,
        threshold: data.threshold ?? null,
        model: data.model || "buffalo_l",
        engine: data.engine || "insightface",
        biometric: data.biometric === true,
      });
      setBlockReason(null);
      const dispatchResponse = await fetch("/api/emergency-bridge/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: candidate.token,
          source: "ai_photo_id",
          situation: t(`photoId.situations.${situation}`),
          locationLabel: locationNote.trim(),
          lat: activeCoords?.lat ?? null,
          lng: activeCoords?.lng ?? null,
          accuracyMeters: activeCoords?.accuracyMeters ?? null,
          dispatchKey: globalThis.crypto?.randomUUID?.() || undefined,
        }),
      });
      const dispatchData = await dispatchResponse.json().catch(() => null);
      setAutoDispatch(
        dispatchData?.ok && dispatchData.dispatch
          ? dispatchData.dispatch
          : null
      );
      setPhase("matched");
    } catch {
      setMatchedCard(null);
      setMatchMeta(null);
      setBlockReason("localPhotoServiceOffline");
      setAutoDispatch(null);
      setPhase("blocked");
    }
  }

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";
  const matchedUrl = matchedCard ? `${origin}/bridge/${matchedCard.token}` : "";

  return {
    cards,
    photoUrl,
    photoLabel,
    targetHintId,
    setTargetHintId,
    situation,
    setSituation,
    locationNote,
    setLocationNote,
    coords,
    gpsLoading,
    phase,
    matchedCard,
    matchMeta,
    blockReason,
    autoDispatch,
    matchedUrl,
    captureGps,
    handleFileChange,
    runIdentification,
  };
}
