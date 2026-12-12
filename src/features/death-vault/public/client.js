// Public client interface for cross-feature Death Vault synchronization
// (used by Beneficiary Access under LEGACY without reaching into private internals).

export { useDeathVaultStore, updateDeathVault, resetDeathVault } from "@/features/death-vault/vaultStore";
export {
  VAULT_PEOPLE,
  VAULT_CATEGORIES,
  getPerson,
  getProtocolStage,
  getBeneficiaryItems,
  computeReadiness,
} from "@/features/death-vault/utils";
export { VaultReaderDialog } from "@/features/death-vault/components/VaultReaderDialog";
export { getCategoryMeta } from "@/features/death-vault/components/vaultTheme";
