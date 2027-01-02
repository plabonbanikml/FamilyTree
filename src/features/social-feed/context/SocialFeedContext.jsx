"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { authClient } from "@/features/auth/authClient";

const SocialFeedContext = createContext(null);

function initialsFromName(name) {
  const clean = typeof name === "string" ? name.trim() : "";
  if (!clean) return "?";
  return clean
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function normalizeApiPost(post) {
  if (!post || !post.id) return null;
  if (post.author && Array.isArray(post.comments)) return post;

  const authorName = post.authorName || "Family member";
  const imageUrl =
    typeof post.imageUrl === "string" && post.imageUrl.trim()
      ? post.imageUrl.trim()
      : null;
  const isShare = Boolean(post.sharedToProfile);

  return {
    id: post.id,
    spaceId: post.spaceId || null,
    kind: isShare ? "share" : "post",
    scope:
      post.visibility === "verifiedCircle" ? "verifiedCircle" : "family",
    category: post.category || "family",
    destination: isShare ? "profile" : "feed",
    profileOwnerId: isShare ? post.authorId : null,
    author: {
      id: post.authorId,
      name: authorName,
      avatar: post.authorAvatar || null,
      initials: post.authorInitials || initialsFromName(authorName),
      badge:
        post.authorBadge && post.authorBadge !== "none"
          ? post.authorBadge
          : null,
      trustPoints: post.authorTrustPoints ?? 30,
    },
    content: post.content || "",
    image: imageUrl ? { src: imageUrl, name: "" } : null,
    images: imageUrl ? [{ src: imageUrl, name: "" }] : [],
    createdAt: post.createdAt || new Date().toISOString(),
    updatedAt: null,
    likeCount: Number(post.likeCount || 0),
    likedByMe: Boolean(post.likedByMe),
    sharedFromPostId: post.sharedFromPostId || null,
    comments: Array.isArray(post.comments)
      ? post.comments.map((comment) => {
          const cName = comment.authorName || "Family member";
          return {
            id: comment.id,
            author: {
              id: comment.authorId,
              name: cName,
              avatar: comment.authorAvatar || null,
              initials: initialsFromName(cName),
            },
            content: comment.text || "",
            createdAt: comment.createdAt || new Date().toISOString(),
            updatedAt: null,
          };
        })
      : [],
  };
}

export function SocialFeedProvider({ children }) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const sessionUserId = session?.user?.id || null;

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestRef = useRef(0);

  const fetchFeed = useCallback(
    async (signal) => {
      const reqId = ++requestRef.current;
      if (!sessionUserId) {
        setPosts([]);
        setError(false);
        setLoading(false);
        return [];
      }

      setLoading(true);
      setError(false);
      try {
        const res = await fetch("/api/social-feed", {
          cache: "no-store",
          signal,
        });
        if (!res.ok) throw new Error("feed_fetch_failed");
        const data = await res.json();
        if (signal?.aborted || reqId !== requestRef.current) return [];
        const normalized = Array.isArray(data?.posts)
          ? data.posts.map(normalizeApiPost).filter(Boolean)
          : [];
        setPosts(normalized);
        return normalized;
      } catch {
        if (!signal?.aborted && reqId === requestRef.current) {
          setError(true);
        }
        return [];
      } finally {
        if (!signal?.aborted && reqId === requestRef.current) {
          setLoading(false);
        }
      }
    },
    [sessionUserId]
  );

  useEffect(() => {
    if (sessionPending || !sessionUserId) return undefined;
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        fetchFeed(controller.signal);
      }
    });
    return () => {
      controller.abort();
      requestRef.current += 1;
    };
  }, [sessionPending, sessionUserId, fetchFeed]);

  const effectivePosts = useMemo(
    () => (sessionUserId ? posts : []),
    [sessionUserId, posts]
  );
  const effectiveLoading = Boolean(sessionUserId) && loading;
  const effectiveError = Boolean(sessionUserId) && error;

  const refresh = useCallback(() => fetchFeed(), [fetchFeed]);

  const getProfileShares = useCallback(
    (userId) =>
      effectivePosts
        .filter(
          (post) =>
            post.profileOwnerId === userId ||
            (post.kind === "share" && post.author?.id === userId)
        )
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [effectivePosts]
  );

  const value = useMemo(
    () => ({
      posts: effectivePosts,
      setPosts,
      currentUserId: sessionUserId,
      loading: effectiveLoading,
      error: effectiveError,
      refresh,
      getProfileShares,
    }),
    [
      effectivePosts,
      sessionUserId,
      effectiveLoading,
      effectiveError,
      refresh,
      getProfileShares,
    ]
  );

  return (
    <SocialFeedContext.Provider value={value}>
      {children}
    </SocialFeedContext.Provider>
  );
}

export function useSocialFeed() {
  const context = useContext(SocialFeedContext);
  if (!context) throw new Error("SocialFeedProvider is required");
  return context;
}
