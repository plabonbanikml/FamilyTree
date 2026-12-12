"use client";

import { createContext, useState } from "react";
import { INITIAL_CONVERSATIONS } from "@/mocks/messaging";

const MessagingContext = createContext(null);

export function MessagingProvider({ children }) {
  const [conversations, setConversations] = useState(INITIAL_CONVERSATIONS);
  return <MessagingContext.Provider value={{ conversations, setConversations }}>{children}</MessagingContext.Provider>;
}
