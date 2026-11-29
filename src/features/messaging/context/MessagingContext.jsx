"use client";

import { createContext, useContext, useState } from "react";
import { INITIAL_CONVERSATIONS } from "@/mocks/messaging";

const MessagingContext = createContext(null);

export function MessagingProvider({ children }) {
  const [conversations, setConversations] = useState(INITIAL_CONVERSATIONS);
  return <MessagingContext.Provider value={{ conversations, setConversations }}>{children}</MessagingContext.Provider>;
}

export function useMessaging() {
  const context = useContext(MessagingContext);
  if (!context) throw new Error("MessagingProvider is required");
  return context;
}
