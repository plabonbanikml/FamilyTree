"use client";

import { createContext, useContext, useState } from "react";
import { DEMO_USER } from "@/mocks/demoUser";

const DemoUserContext = createContext(null);

export function DemoUserProvider({ enabled, children }) {
  const [pendingEmail, setPendingEmail] = useState(null);

  return (
    <DemoUserContext.Provider
      value={{ user: enabled ? DEMO_USER : null, enabled, pendingEmail, setPendingEmail }}
    >
      {children}
    </DemoUserContext.Provider>
  );
}

export function useDemoContext() {
  const context = useContext(DemoUserContext);
  if (!context) throw new Error("DemoUserProvider is required");
  return context;
}
