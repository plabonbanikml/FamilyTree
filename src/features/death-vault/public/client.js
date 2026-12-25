// Client-safe legacy viewing interface. Persisted vault state comes only from
// authenticated server APIs; the local draft store is not an access source.
export { useVaultFamilyMembers } from "@/features/death-vault/hooks/useVaultFamilyMembers";
export { mapApiVaultToUiState } from "@/features/death-vault/mappers";
export {
  VAULT_CATEGORIES,
  addDaysIso,
  createEmptyVaultState,
  getPersonFromMembers,
  getProtocolStage,
  getBeneficiaryItems,
  getAcceptedQuorumCount,
  getManualItemVoteCount,
  isManualItemApproved,
  isReportExpired,
  normalizeAttachments,
  quorumStatus,
  computeReadiness,
  getShortName,
  todayIso,
} from "@/features/death-vault/utils";
export { VaultReaderDialog } from "@/features/death-vault/components/VaultReaderDialog";
export { VaultMemberAvatar } from "@/features/death-vault/components/VaultMemberAvatar";
export { getCategoryMeta } from "@/features/death-vault/components/vaultTheme";
