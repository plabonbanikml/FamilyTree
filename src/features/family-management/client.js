"use client";

// Public client-safe collaboration surface. Contains fictional browser state only.
export { useFamilyWorkspace, updateWorkspace, updateActiveSpace, replaceSessionFamilySpaces, makeInviteCode } from "./hooks/useFamilyWorkspace";
export { useFamilySpaceMembers } from "./hooks/useFamilySpaceMembers";
export { FamilyAccessPanel } from "./components/FamilyAccessPanel";
export { FamilyInvitationPanel } from "./components/FamilyInvitationPanel";
export { FamilyStorageRecovery } from "./components/FamilyStorageRecovery";
export { activeSpaces } from "./domain/workspace";
export { requestClaim, reviewClaim } from "./domain/workspace";
