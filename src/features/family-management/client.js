"use client";

// Public client-safe collaboration surface backed by MariaDB session spaces.
export {
  useFamilyWorkspace,
  updateWorkspace,
  updateActiveSpace,
  replaceSessionFamilySpaces,
} from "./hooks/useFamilyWorkspace";
export { useFamilySpaceMembers } from "./hooks/useFamilySpaceMembers";
export { FamilyAccessPanel } from "./components/FamilyAccessPanel";
export { FamilyInvitationPanel } from "./components/FamilyInvitationPanel";
export { activeSpaces, requestClaim, reviewClaim } from "./domain/workspace";
