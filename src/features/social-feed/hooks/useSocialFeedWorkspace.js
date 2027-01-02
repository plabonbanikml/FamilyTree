"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/features/auth/authClient";
import { useSocialFeed } from "@/features/social-feed/context/SocialFeedContext";
import { useFamilySpaceMembers } from "@/features/family-management/client";
import { derivePersonInitials } from "@/components/shared/MemberAvatar";
import { computeTrustProfile } from "@/features/social-feed/data/verifiedCircle";
import { sortPosts } from "@/features/social-feed/utils/feed";

export function useSocialFeedWorkspace() {
  const t = useTranslations("SocialFeed");
  const { data: session } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;
  const sessionUserName =
    session?.user?.name || session?.user?.email?.split("@")[0] || "";

  const { posts, loading, error, refresh } = useSocialFeed();
  const {
    spaces,
    loading: spacesLoading,
    getMembersForSpace,
  } = useFamilySpaceMembers();

  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [myActive, setMyActive] = useState(true);

  const [suggestions, setSuggestions] = useState([]);
  const [pendingTargetIds, setPendingTargetIds] = useState([]);
  const [profileInfo, setProfileInfo] = useState(null);
  const [connectingId, setConnectingId] = useState(null);
  const sideReqRef = useRef(0);
  const publishInFlightRef = useRef(false);

  const loadSidebarData = useCallback(
    async (signal) => {
      const reqId = ++sideReqRef.current;
      if (!sessionUserId) return;
      try {
        const [friendsRes, profileRes] = await Promise.all([
          fetch("/api/friends", { cache: "no-store", signal }),
          fetch("/api/profile", { cache: "no-store", signal }),
        ]);
        if (signal?.aborted || reqId !== sideReqRef.current) return;

        if (friendsRes.ok) {
          const friendsData = await friendsRes.json();
          setSuggestions(
            Array.isArray(friendsData?.suggestions)
              ? friendsData.suggestions.slice(0, 4)
              : []
          );
          setPendingTargetIds(
            Array.isArray(friendsData?.outgoing)
              ? friendsData.outgoing.map((item) => item.userId)
              : []
          );
        }
        if (profileRes.ok) {
          const pData = await profileRes.json();
          setProfileInfo(pData?.profile || pData || null);
        }
      } catch {
        // Non-critical sidebar data fails quietly
      }
    },
    [sessionUserId]
  );

  useEffect(() => {
    if (!sessionUserId) return undefined;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadSidebarData(controller.signal);
      }
    });
    return () => {
      controller.abort();
      sideReqRef.current += 1;
    };
  }, [sessionUserId, loadSidebarData]);

  const vaultActive = useMemo(() => {
    if (!sessionUserId || typeof window === "undefined") return false;
    try {
      const raw = window.localStorage.getItem(
        `familytree-death-vault-v3:${sessionUserId}`
      );
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.spaceId);
    } catch {
      return false;
    }
  }, [sessionUserId]);

  const trustState = useMemo(() => {
    const profileComplete = Boolean(
      profileInfo?.bio?.trim() ||
        profileInfo?.city?.trim() ||
        profileInfo?.displayName?.trim() ||
        sessionUserName
    );
    const tier = profileInfo?.verifiedTier;
    const kycVerified =
      tier === "blue" || tier === "golden" || Boolean(session?.user?.emailVerified);
    return {
      profileComplete,
      kycVerified,
      vaultActive,
    };
  }, [profileInfo, sessionUserName, session?.user?.emailVerified, vaultActive]);

  const trust = useMemo(() => computeTrustProfile(trustState), [trustState]);

  const author = useMemo(
    () => ({
      id: sessionUserId || "",
      name: sessionUserName || t("currentUserFallback"),
      initials: derivePersonInitials({ name: sessionUserName }),
      badge: trust.tier !== "unverified" ? trust.tier : null,
      avatar: profileInfo?.images?.avatar || session?.user?.image || null,
    }),
    [sessionUserId, sessionUserName, trust.tier, profileInfo?.images?.avatar, session?.user?.image, t]
  );

  const familyPresenceMembers = useMemo(() => {
    const map = new Map();
    for (const space of spaces) {
      for (const member of getMembersForSpace(space.id)) {
        if (!map.has(member.id)) {
          map.set(member.id, { ...member, spaceName: space.name });
        }
      }
    }
    return Array.from(map.values());
  }, [spaces, getMembersForSpace]);

  const shareCounts = useMemo(() => {
    const counts = new Map();
    for (const post of posts) {
      if (post.sharedFromPostId) {
        counts.set(
          post.sharedFromPostId,
          (counts.get(post.sharedFromPostId) || 0) + 1
        );
      }
    }
    return counts;
  }, [posts]);

  const orderedPosts = useMemo(() => {
    const sorted = sortPosts(posts);
    const q = query.trim().toLowerCase();
    return sorted.filter((post) => {
      if (filter === "family" && post.scope === "verifiedCircle") return false;
      if (filter === "verified" && post.scope !== "verifiedCircle") return false;
      if (filter === "photos" && !post.images?.length && !post.image) return false;
      if (!q) return true;
      return `${post.content || ""} ${post.author?.name || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [posts, filter, query]);

  async function publish(content, images, scope = "family") {
    if (publishInFlightRef.current) return { ok: false, skipped: true };
    publishInFlightRef.current = true;
    try {
      const res = await fetch("/api/social-feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          imageUrl: images?.[0]?.src || null,
          category: scope === "verifiedCircle" ? "friends" : "family",
          visibility: scope,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message = data?.error === "noSpace" ? t("noSpaceError") : t("actionError");
        toast.error(message);
        return { ok: false, message };
      }
      await refresh();
      toast.success(t("postPublished"));
      return { ok: true };
    } catch {
      const message = t("actionError");
      toast.error(message);
      return { ok: false, message };
    } finally {
      publishInFlightRef.current = false;
    }
  }

  async function patchPost(postId, payload, successKey = null) {
    try {
      const res = await fetch(`/api/social-feed/${encodeURIComponent(postId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      await refresh();
      if (successKey) toast.success(t(successKey));
    } catch {
      toast.error(t("actionError"));
    }
  }

  async function removePost(postId) {
    try {
      const res = await fetch(`/api/social-feed/${encodeURIComponent(postId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      await refresh();
      toast.success(t("postDeleted"));
    } catch {
      toast.error(t("actionError"));
    }
  }

  async function handleConnectSuggestion(person) {
    if (!person?.userId || pendingTargetIds.includes(person.userId)) return;
    setConnectingId(person.userId);
    try {
      const res = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request",
          targetUserId: person.userId,
        }),
      });
      if (!res.ok) {
        toast.error(t("actionError"));
        return;
      }
      setPendingTargetIds((curr) => [...curr, person.userId]);
      toast.success(t("trust.connectedToast", { name: person.name }));
    } catch {
      toast.error(t("actionError"));
    } finally {
      setConnectingId(null);
    }
  }

  const emptyCopy = useMemo(() => {
    if (query.trim()) {
      return {
        title: t("searchEmptyTitle"),
        description: t("searchEmptyDescription"),
        canReset: true,
      };
    }
    if (filter === "verified") {
      return {
        title: t("friendsEmptyTitle"),
        description: t("friendsEmptyDescription"),
        canReset: true,
      };
    }
    if (filter === "photos") {
      return {
        title: t("photosEmptyTitle"),
        description: t("photosEmptyDescription"),
        canReset: true,
      };
    }
    return {
      title: t("emptyTitle"),
      description: t("emptyDescription"),
      canReset: filter !== "all",
    };
  }, [query, filter, t]);

  return {
    sessionUserId,
    posts,
    loading,
    error,
    refresh,
    spacesLoading,
    hasSpace: spaces.length > 0,
    filter,
    setFilter,
    query,
    setQuery,
    myActive,
    setMyActive,
    suggestions,
    pendingTargetIds,
    connectingId,
    trustState,
    trust,
    author,
    familyPresenceMembers,
    shareCounts,
    orderedPosts,
    emptyCopy,
    publish,
    patchPost,
    removePost,
    handleConnectSuggestion,
  };
}
