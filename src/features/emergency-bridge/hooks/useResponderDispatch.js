"use client";

import { useEffect, useRef, useState } from "react";
import { dispatchBridgeAlert } from "@/features/emergency-bridge/client";

export function useResponderDispatch({
  card,
  publicMode = false,
  source = "qr_scan",
  initialLocation = null,
  initialDispatch = null,
  onDispatched,
}) {
  const latestLog = Array.isArray(card?.logs) ? card.logs[0] : null;
  const startingCoords =
    initialLocation ||
    (typeof latestLog?.latitude === "number" &&
    typeof latestLog?.longitude === "number"
      ? {
          lat: latestLog.latitude,
          lng: latestLog.longitude,
          accuracyMeters: latestLog.accuracyMeters || 25,
          label: latestLog.locationLabel || "",
        }
      : null);

  const [gpsStatus, setGpsStatus] = useState(initialLocation ? "locked" : "ready");
  const [coords, setCoords] = useState(startingCoords);
  const [locationNote, setLocationNote] = useState("");
  const [dispatching, setDispatching] = useState(false);
  const [dispatchResult, setDispatchResult] = useState(initialDispatch);
  const autoTriggeredRef = useRef(false);

  const visibility = card?.visibility || {
    showBloodGroup: true,
    showAllergies: true,
    showConditions: true,
    showMedications: true,
    showEmergencyContacts: true,
    notifyFamilyOnScan: true,
  };
  const automation = card?.automation || {
    autoCaptureGpsOnScan: true,
    autoNotifyFamilyInApp: true,
    autoPostEmergencyFeed: true,
  };
  const contacts = Array.isArray(card?.contacts) ? card.contacts : [];
  const showContacts =
    visibility.showEmergencyContacts !== false && visibility.showContacts !== false;

  async function dispatchAlert(resolvedCoords, noteText = "") {
    if (!card?.token) return;
    setDispatching(true);
    const activeCoords = resolvedCoords || coords;
    const label = noteText.trim() || activeCoords?.label || "";
    if (!activeCoords) setGpsStatus("fallback");
    try {
      const dispatch = await dispatchBridgeAlert({
        token: card.token,
        source,
        situation:
          source === "ai_photo_id" ? "Emergency AI Photo Match" : "Emergency QR Scan",
        locationLabel: label,
        lat: activeCoords?.lat ?? null,
        lng: activeCoords?.lng ?? null,
        accuracyMeters: activeCoords?.accuracyMeters ?? null,
        dispatchKey: globalThis.crypto?.randomUUID?.() || undefined,
      });
      if (dispatch) {
        setDispatchResult(dispatch);
        onDispatched?.(dispatch);
      }
    } catch {
      // Quietly fail if offline
    } finally {
      setDispatching(false);
    }
  }

  function requestLiveGps(andAutoDispatch = false) {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setCoords(null);
      setGpsStatus("fallback");
      if (andAutoDispatch) dispatchAlert(null);
      return;
    }
    setGpsStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyMeters: Math.round(position.coords.accuracy || 20),
          label: `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
        };
        setCoords(nextCoords);
        setGpsStatus("locked");
        if (andAutoDispatch) dispatchAlert(nextCoords);
      },
      () => {
        setCoords(null);
        setGpsStatus("fallback");
        if (andAutoDispatch) dispatchAlert(null);
      },
      { enableHighAccuracy: true, timeout: 4500, maximumAge: 15000 },
    );
  }

  useEffect(() => {
    if (
      !publicMode ||
      !card?.active ||
      autoTriggeredRef.current ||
      initialDispatch
    ) {
      return undefined;
    }
    if (automation.autoCaptureGpsOnScan && visibility.notifyFamilyOnScan) {
      autoTriggeredRef.current = true;
      const timer = setTimeout(() => requestLiveGps(true), 0);
      return () => clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publicMode, card?.id]);

  return {
    gpsStatus,
    coords,
    locationNote,
    setLocationNote,
    dispatching,
    dispatchResult,
    visibility,
    automation,
    contacts,
    showContacts,
    dispatchAlert,
    requestLiveGps,
  };
}
