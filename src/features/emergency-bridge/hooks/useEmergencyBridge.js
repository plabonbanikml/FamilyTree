"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import { useFamilySpaceMembers } from "@/features/family-management/client";

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const EMPTY_NEW_CARD = {
  personName: "",
  relationLabel: "Family Member",
  bloodGroup: "O+",
  allergies: "",
  medications: "",
  medicalNotes: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
};

export function useEmergencyBridge() {
  const t = useTranslations("EmergencyBridge");
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const { spaces, sessionUserName, getMembersForSpace } =
    useFamilySpaceMembers();

  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedLogId, setSelectedLogId] = useState(null);
  const [tab, setTab] = useState("card");
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  const [medicalDraft, setMedicalDraft] = useState({
    bloodGroup: "",
    age: "",
    allergies: "",
    conditions: "",
    medications: "",
    medicalNotes: "",
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [newCard, setNewCard] = useState(EMPTY_NEW_CARD);

  const familyNames = useMemo(() => {
    const names = new Set();
    if (sessionUserName) names.add(sessionUserName);
    for (const sp of spaces) {
      for (const m of getMembersForSpace(sp.id)) {
        if (m.name) names.add(m.name);
      }
    }
    return Array.from(names);
  }, [spaces, sessionUserName, getMembersForSpace]);

  const loadCards = useCallback(async () => {
    if (!sessionUserId) {
      setCards([]);
      setError(false);
      setLoading(false);
      return [];
    }
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/emergency-bridge", { cache: "no-store" });
      if (!res.ok) throw new Error("bridge_fetch_failed");
      const data = await res.json();
      const list = Array.isArray(data?.cards) ? data.cards : [];
      setCards(list);
      if (list.length > 0) {
        setSelectedId((curr) =>
          curr && list.some((item) => item.id === curr) ? curr : list[0].id
        );
      }
      return list;
    } catch {
      setError(true);
      return [];
    } finally {
      setLoading(false);
    }
  }, [sessionUserId]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    Promise.resolve().then(() => loadCards());
    return undefined;
  }, [sessionPending, sessionUserId, loadCards]);

  const card = useMemo(
    () => cards.find((entry) => entry.id === selectedId) || cards[0] || null,
    [cards, selectedId]
  );

  useEffect(() => {
    if (!card) return;
    Promise.resolve().then(() => {
      setMedicalDraft({
        bloodGroup: card.bloodGroup || "",
        age: card.age ? String(card.age) : "",
        allergies: card.allergies || "",
        conditions: card.conditions || "",
        medications: card.medications || "",
        medicalNotes: card.medicalNotes || "",
      });
    });
  }, [card?.id, card?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const publicPath = card ? `/bridge/${card.token}` : "";
  const publicUrl = card ? `${origin}${publicPath}` : "";

  async function updateCard(payload, successKey = "automation.savedToast") {
    if (!card) return;
    setSaving(true);
    try {
      const res = await fetch("/api/emergency-bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update", id: card.id, ...payload }),
      });
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      await loadCards();
      if (successKey) toast.success(t(successKey));
    } catch {
      toast.error(t("actionError"));
    } finally {
      setSaving(false);
    }
  }

  async function handleRotateToken() {
    if (!card) return;
    setSaving(true);
    try {
      const res = await fetch("/api/emergency-bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "rotateToken", id: card.id }),
      });
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      await loadCards();
      toast.success(t("notices.tokenRotated"));
    } catch {
      toast.error(t("actionError"));
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateCard(e) {
    e.preventDefault();
    if (
      !newCard.personName.trim() ||
      !newCard.emergencyContactName.trim() ||
      !newCard.emergencyContactPhone.trim()
    ) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/emergency-bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCard),
      });
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      const data = await res.json();
      setNewCard(EMPTY_NEW_CARD);
      setCreateOpen(false);
      await loadCards();
      if (data?.card?.id) setSelectedId(data.card.id);
      toast.success(t("notices.cardCreated"));
    } catch {
      toast.error(t("actionError"));
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyLink() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      toast.success(t("notices.linkCopied"));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info(publicUrl);
    }
  }

  async function handleTestScan() {
    if (!card) return;
    setSaving(true);
    try {
      const res = await fetch("/api/emergency-bridge/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: card.token,
          source: "qr_scan",
          situation: t("scans.testScan"),
          locationLabel: "",
          lat: null,
          lng: null,
          accuracyMeters: null,
        }),
      });
      if (res.ok) {
        await loadCards();
        toast.success(t("notices.scanLogged"));
      }
    } catch {
      toast.error(t("actionError"));
    } finally {
      setSaving(false);
    }
  }

  async function handleEnrollReferencePhoto(file) {
    if (!card || !file) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("cardId", card.id);
      formData.append("photo", file);
      const res = await fetch("/api/emergency-bridge/photo-enroll", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const code = data?.error || "";
        const errorMap = {
          photoIdNotConsented: "photoId.errors.photoIdNotConsented",
          no_face_detected: "photoId.errors.noFaceDetected",
          multiple_faces_detected: "photoId.errors.multipleFacesDetected",
          low_detection_confidence: "photoId.errors.lowDetectionConfidence",
          face_too_small: "photoId.errors.faceTooSmall",
          image_too_small: "photoId.errors.imageTooSmall",
          image_too_blurry: "photoId.errors.imageTooBlurry",
          poor_lighting: "photoId.errors.poorLighting",
          localPhotoServiceOffline: "photoId.errors.localPhotoServiceOffline",
        };
        toast.error(errorMap[code] ? t(errorMap[code]) : t("actionError"));
        return;
      }
      await loadCards();
      toast.success(t("photoId.referenceSavedToast"));
    } catch {
      toast.error(t("actionError"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteReferencePhoto() {
    if (!card) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/emergency-bridge/photo-enroll?cardId=${encodeURIComponent(card.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      await loadCards();
      toast.success(t("photoId.referenceRemovedToast"));
    } catch {
      toast.error(t("actionError"));
    } finally {
      setSaving(false);
    }
  }

  const effectiveLoading = Boolean(sessionUserId) && loading;
  const logs = Array.isArray(card?.logs) ? card.logs : [];
  const activeLog =
    logs.find(
      (s) =>
        s.id === selectedLogId &&
        typeof s.latitude === "number" &&
        typeof s.longitude === "number"
    ) ||
    logs.find(
      (s) =>
        typeof s.latitude === "number" && typeof s.longitude === "number"
    ) ||
    null;

  return {
    cards,
    card,
    logs,
    activeLog,
    familyNames,
    effectiveLoading,
    error,
    selectedLogId,
    setSelectedLogId,
    setSelectedId,
    tab,
    setTab,
    copied,
    saving,
    publicPath,
    publicUrl,
    medicalDraft,
    setMedicalDraft,
    createOpen,
    setCreateOpen,
    newCard,
    setNewCard,
    loadCards,
    updateCard,
    handleRotateToken,
    handleCreateCard,
    handleCopyLink,
    handleTestScan,
    handleEnrollReferencePhoto,
    handleDeleteReferencePhoto,
  };
}
