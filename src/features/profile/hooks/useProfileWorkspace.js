"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "@/features/auth/authClient";
import {
  notifyProfileUpdated,
  profileRequest,
  updateProfile,
} from "@/features/profile/client";
import { useSocialFeed, sortPosts } from "@/features/social-feed/client";

const EMPTY_DRAFT = {
  displayName: "",
  dateOfBirth: "",
  bio: "",
  location: "",
  occupation: "",
  education: "",
  phone: "",
  visibleToFamily: false,
  showBirthday: false,
  showContact: false,
};

export function useProfileWorkspace(initialMember = null) {
  const t = useTranslations("Profile");
  const router = useRouter();
  const searchParams = useSearchParams();
  const memberParam = searchParams.get("member") || initialMember || null;
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const { posts, refresh: refreshFeed } = useSocialFeed();

  const [myProfile, setMyProfile] = useState(null);
  const [connections, setConnections] = useState([]);
  const [viewedMember, setViewedMember] = useState(null);
  const [loadedMemberParam, setLoadedMemberParam] = useState(null);
  const [upcomingEvent, setUpcomingEvent] = useState(null);
  const [loading, setLoading] = useState(false);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  const loadMyData = useCallback(async () => {
    if (!sessionUserId) return;
    setLoading(true);
    try {
      const [profileRes, connRes, overviewRes] = await Promise.all([
        profileRequest("/api/profile"),
        profileRequest("/api/profile/connections").catch(() => []),
        fetch("/api/dashboard/overview", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);
      setMyProfile(profileRes);
      setConnections(
        Array.isArray(connRes)
          ? connRes
          : Array.isArray(connRes?.connections)
            ? connRes.connections
            : []
      );
      setUpcomingEvent(overviewRes?.upcomingEvents?.[0] || null);
      return profileRes;
    } catch {
      toast.error(t("loadError"));
      return null;
    } finally {
      setLoading(false);
    }
  }, [sessionUserId, t]);

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    Promise.resolve().then(() => loadMyData());
    return undefined;
  }, [sessionPending, sessionUserId, loadMyData]);

  useEffect(() => {
    if (!memberParam || sessionPending || !sessionUserId) return undefined;
    let active = true;
    profileRequest(`/api/profile/people/${encodeURIComponent(memberParam)}`)
      .then((member) => {
        if (!active) return;
        setViewedMember(member?.isSelf ? null : member);
        setLoadedMemberParam(memberParam);
      })
      .catch(() => {
        if (!active) return;
        setViewedMember(null);
        setLoadedMemberParam(memberParam);
        toast.error(t("loadError"));
      });
    return () => {
      active = false;
    };
  }, [sessionPending, sessionUserId, memberParam, t]);

  const effectiveViewedMember = memberParam ? viewedMember : null;
  const memberLoading = Boolean(memberParam && loadedMemberParam !== memberParam);
  const isSelf = !effectiveViewedMember;
  const activeProfile = isSelf ? myProfile : effectiveViewedMember;
  const fullName =
    activeProfile?.displayName ||
    activeProfile?.name ||
    session?.user?.name ||
    "";
  const avatarSrc = activeProfile?.images?.avatar || null;
  const coverSrc = activeProfile?.images?.cover || null;

  const ownPosts = useMemo(() => {
    if (!isSelf || !sessionUserId) return [];
    return sortPosts(posts.filter((post) => post.author?.id === sessionUserId));
  }, [isSelf, sessionUserId, posts]);

  function openEditDialog() {
    if (!myProfile) return;
    setDraft({
      displayName: myProfile.displayName || "",
      dateOfBirth: myProfile.dateOfBirth || "",
      bio: myProfile.bio || "",
      location: myProfile.location || "",
      occupation: myProfile.occupation || "",
      education: myProfile.education || "",
      phone: myProfile.phone || "",
      visibleToFamily: Boolean(myProfile.visibleToFamily),
      showBirthday: Boolean(myProfile.showBirthday),
      showContact: Boolean(myProfile.showContact),
    });
    setEditing(true);
  }

  const resetToSelf = useCallback(() => {
    setViewedMember(null);
    setLoadedMemberParam(null);
    if (memberParam) {
      router.replace("/profile", { scroll: false });
    }
  }, [memberParam, router]);

  async function selectConnection(conn) {
    const personId = conn.personId || conn.id;
    if (!personId) return;
    try {
      const member = await profileRequest(
        `/api/profile/people/${encodeURIComponent(personId)}`
      );
      if (member?.isSelf) {
        resetToSelf();
        return;
      }
      setViewedMember({
        ...member,
        relationship: conn.relationship || conn.type || "",
      });
      setLoadedMemberParam(personId);
      router.replace(`/profile?member=${encodeURIComponent(personId)}`, {
        scroll: false,
      });
    } catch {
      toast.error(t("loadError"));
    }
  }

  async function uploadImage(kind, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const maxBytes = kind === "avatar" ? 2_000_000 : 4_000_000;
    if (file.size > maxBytes) {
      toast.error(t("imageTooLarge"));
      return;
    }
    try {
      const res = await fetch(`/api/profile/images/${kind}`, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!res.ok) throw new Error("upload_failed");
      const fresh = await loadMyData();
      if (fresh?.id) notifyProfileUpdated(fresh);
      if (kind === "avatar") await refreshFeed?.();
      toast.success(t("saved"));
    } catch {
      toast.error(t("saveError"));
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!myProfile) return;
    if (!draft.displayName.trim() || !draft.dateOfBirth) {
      toast.error(t("requiredFields"));
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile({
        displayName: draft.displayName.trim(),
        dateOfBirth: draft.dateOfBirth,
        bio: draft.bio,
        location: draft.location,
        occupation: draft.occupation,
        education: draft.education,
        phone: draft.phone,
        visibleToFamily: Boolean(draft.visibleToFamily),
        showBirthday: Boolean(draft.showBirthday),
        showContact: Boolean(draft.showContact),
        revision: myProfile.revision ?? 0,
      });
      setMyProfile(updated);
      notifyProfileUpdated(updated);
      setEditing(false);
      toast.success(t("saved"));
    } catch {
      toast.error(t("saveError"));
    } finally {
      setSaving(false);
    }
  }

  async function patchPost(postId, payload, successKey = null) {
    try {
      const res = await fetch(
        `/api/social-feed/${encodeURIComponent(postId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (res.ok) {
        await refreshFeed();
        if (successKey) toast.success(t(successKey));
      }
    } catch {
      // Quietly handle transient failure
    }
  }

  async function deleteFeedPost(postId) {
    const res = await fetch(`/api/social-feed/${encodeURIComponent(postId)}`, {
      method: "DELETE",
    });
    if (res.ok) await refreshFeed();
  }

  return {
    sessionUserId,
    myProfile,
    connections,
    viewedMember: effectiveViewedMember,
    setViewedMember,
    memberLoading,
    resetToSelf,
    upcomingEvent,
    loading,
    isSelf,
    activeProfile,
    fullName,
    avatarSrc,
    coverSrc,
    ownPosts,
    editing,
    setEditing,
    saving,
    draft,
    setDraft,
    openEditDialog,
    selectConnection,
    uploadImage,
    saveProfile,
    patchPost,
    deleteFeedPost,
  };
}
