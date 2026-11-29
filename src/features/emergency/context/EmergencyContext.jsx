"use client";

import { createContext, useContext, useState } from "react";
import { INITIAL_EMERGENCIES } from "@/mocks/emergency";

const EmergencyContext = createContext(null);

export function EmergencyProvider({ children }) {
  const [emergencies, setEmergencies] = useState(INITIAL_EMERGENCIES);
  const [currentMemberId, setCurrentMemberId] = useState("demo-user-001");
  return <EmergencyContext.Provider value={{ emergencies, setEmergencies, currentMemberId, setCurrentMemberId }}>{children}</EmergencyContext.Provider>;
}

export function useEmergency() {
  const value = useContext(EmergencyContext);
  if (!value) throw new Error("EmergencyProvider is required");
  return value;
}
