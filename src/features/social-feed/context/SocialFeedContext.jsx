"use client";

import { createContext, useContext, useState } from "react";
import { selectProfileShares } from "@/features/social-feed/utils/feed";

const SocialFeedContext = createContext(null);

export function SocialFeedProvider({ children }) {
  const [posts, setPosts] = useState([]);
  return <SocialFeedContext.Provider value={{ posts, setPosts, getProfileShares: (userId) => selectProfileShares(posts, userId) }}>{children}</SocialFeedContext.Provider>;
}

export function useSocialFeed() {
  const context = useContext(SocialFeedContext);
  if (!context) throw new Error("SocialFeedProvider is required");
  return context;
}
