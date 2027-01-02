"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  MAX_IMAGES_PER_ENTRY,
  MAX_INLINE_PREVIEW_BYTES,
  MAX_MEDIA_BYTES,
  MAX_VIDEO_PER_ENTRY,
  normalizeEntryMedia,
  todayIso,
} from "@/features/memorial/utils";
import { readFileAsDataUrl } from "@/lib/browserFiles";

const makeId = () =>
  globalThis.crypto?.randomUUID?.() || `media-${Date.now()}-${Math.random()}`;

export function useArchiveItemForm({ initialItem, onSave, onOpenChange }) {
  const t = useTranslations("Memorial");
  const isEditing = Boolean(initialItem?.id);

  const [category, setCategory] = useState(initialItem?.category || "notes");
  const [title, setTitle] = useState(initialItem?.title || "");
  const [year, setYear] = useState(initialItem?.year ?? "");
  const [summary, setSummary] = useState(initialItem?.summary || "");
  // M2: Strict Opt-In default for every new entry
  const [visibility, setVisibility] = useState(initialItem?.visibility || "private");
  const [allowAi, setAllowAi] = useState(
    Boolean(initialItem?.allowAi && initialItem?.visibility === "memorial"),
  );
  const [media, setMedia] = useState(() => normalizeEntryMedia(initialItem));
  const [mediaError, setMediaError] = useState("");
  const [readingFiles, setReadingFiles] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const hasVideo = media.some((entry) => entry.kind === "video");
  const imageCount = media.filter((entry) => entry.kind === "image").length;

  function handleVisibilityChange(checked) {
    setVisibility(checked ? "memorial" : "private");
    if (!checked) setAllowAi(false);
  }

  async function handleImageUpload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    if (hasVideo) {
      setMediaError(t("dialog.mediaModeConflict"));
      return;
    }

    const slots = MAX_IMAGES_PER_ENTRY - imageCount;
    if (slots <= 0) {
      setMediaError(t("dialog.maxImagesError", { max: MAX_IMAGES_PER_ENTRY }));
      return;
    }

    setReadingFiles(true);
    const added = [];
    let err = "";
    for (const file of files) {
      if (added.length >= slots) {
        err = t("dialog.maxImagesError", { max: MAX_IMAGES_PER_ENTRY });
        break;
      }
      if (file.size > MAX_MEDIA_BYTES) {
        err = t("dialog.fileSizeError", { name: file.name });
        continue;
      }
      const inlineUrl =
        file.size <= MAX_INLINE_PREVIEW_BYTES ? await readFileAsDataUrl(file) : null;
      added.push({
        id: makeId(),
        kind: "image",
        name: file.name,
        type: file.type,
        size: file.size,
        url: inlineUrl,
      });
    }
    if (added.length) setMedia((prev) => [...prev, ...added]);
    setMediaError(err);
    setReadingFiles(false);
  }

  function handleVideoUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (imageCount > 0) {
      setMediaError(t("dialog.mediaModeConflict"));
      return;
    }
    if (hasVideo && media.length >= MAX_VIDEO_PER_ENTRY) {
      setMediaError(t("dialog.maxVideoError"));
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      setMediaError(t("dialog.fileSizeError", { name: file.name }));
      return;
    }
    setMediaError("");
    // Videos store metadata cleanly in browser preview mode until backend upload storage is wired (Step 2/3).
    setMedia([
      {
        id: makeId(),
        kind: "video",
        name: file.name,
        type: file.type,
        size: file.size,
        url: null,
      },
    ]);
  }

  function removeMedia(id) {
    setMedia((prev) => prev.filter((item) => item.id !== id));
    setMediaError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (savingRef.current || readingFiles || !title.trim() || !summary.trim()) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const ok = await onSave({
        id: initialItem?.id || null,
        category,
        title: title.trim(),
        year: String(year || "").trim(),
        summary: summary.trim(),
        visibility,
        allowAi: visibility === "memorial" ? allowAi : false,
        media,
        updatedAt: todayIso(),
      });
      if (ok !== false) {
        onOpenChange(false);
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return {
    isEditing,
    category,
    setCategory,
    title,
    setTitle,
    year,
    setYear,
    summary,
    setSummary,
    visibility,
    allowAi,
    setAllowAi,
    media,
    mediaError,
    readingFiles,
    saving,
    hasVideo,
    imageCount,
    handleVisibilityChange,
    handleImageUpload,
    handleVideoUpload,
    removeMedia,
    handleSubmit,
  };
}
