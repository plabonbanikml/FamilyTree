"use client";

import { useDemoContext } from "@/features/auth/context/DemoUserContext";

export function useDemoUser() {
  const { user, enabled } = useDemoContext();
  return { user, enabled };
}
