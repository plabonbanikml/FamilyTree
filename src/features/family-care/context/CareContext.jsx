"use client";

import { createContext, useContext, useState } from "react";
import { INITIAL_CARE_STATE } from "@/mocks/familyCare";

const CareContext = createContext(null);

export function CareProvider({ children }) {
  const [care, setCare] = useState(INITIAL_CARE_STATE);
  return <CareContext.Provider value={{ care, setCare }}>{children}</CareContext.Provider>;
}

export function useCare() {
  const value = useContext(CareContext);
  if (!value) throw new Error("CareProvider is required");
  return value;
}
