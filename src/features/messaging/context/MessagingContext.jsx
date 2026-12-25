"use client";

import { createContext, useState } from "react";

const MessagingContext = createContext(null);

export function MessagingProvider({ children }) {
  const [conversations, setConversations] = useState([]);
  return (
    <MessagingContext.Provider value={{ conversations, setConversations }}>
      {children}
    </MessagingContext.Provider>
  );
}
