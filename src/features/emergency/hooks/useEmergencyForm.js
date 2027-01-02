"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { createEmergencyAlert } from "@/features/emergency/client";

const INITIAL_FORM = (defaultName = "") => ({
  title: "",
  category: "hospital",
  priority: "urgent",
  affectedMemberName: defaultName,
  location: "",
  bloodGroup: "",
  contactPhone: "",
  description: "",
  visibility: "family",
  tasksInput: "",
});

export function useEmergencyForm({ members = [], currentUserName = "", onCreated }) {
  const t = useTranslations("EmergencyFeed");
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState(() => INITIAL_FORM(currentUserName));

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleOpenChange(next) {
    setOpen(next);
    if (next) {
      setError("");
      setForm((curr) => ({
        ...curr,
        affectedMemberName: curr.affectedMemberName || currentUserName,
      }));
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      setError(t("requiredFields"));
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const tasks = form.tasksInput
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const result = await createEmergencyAlert({
        title: form.title.trim(),
        category: form.category,
        priority: form.priority,
        affectedMemberName: form.affectedMemberName || currentUserName,
        location: form.location.trim(),
        bloodGroup: form.bloodGroup || "",
        contactPhone: form.contactPhone.trim(),
        description: form.description.trim(),
        visibility: form.visibility,
        tasks,
      });
      if (!result.ok) {
        setError(result.error === "noSpace" ? t("noSpaceError") : t("actionError"));
        return;
      }
      toast.success(t("savedLocal"));
      setForm(INITIAL_FORM(currentUserName));
      setOpen(false);
      await onCreated?.();
    } catch {
      setError(t("actionError"));
    } finally {
      setSubmitting(false);
    }
  }

  const memberOptions = [
    ...(currentUserName ? [{ id: "self", name: currentUserName }] : []),
    ...members.filter((m) => m.name && m.name !== currentUserName),
  ];

  return {
    open,
    setOpen,
    submitting,
    error,
    form,
    memberOptions,
    update,
    handleOpenChange,
    submit,
  };
}
