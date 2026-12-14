"use client";

import { createContext, useContext, useState } from "react";

const EmergencyContext = createContext(null);

export function EmergencyProvider({ children }) {
  const [emergencies, setEmergencies] = useState([]);
  const [currentMemberId, setCurrentMemberId] = useState(null);
  return <EmergencyContext.Provider value={{ emergencies, setEmergencies, currentMemberId, setCurrentMemberId }}>{children}</EmergencyContext.Provider>;
}

export function useEmergency() {
  const value = useContext(EmergencyContext);
  if (!value) throw new Error("EmergencyProvider is required");
  return value;
}
