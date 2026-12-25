import "server-only";

export {
  getOwnerVault,
  createOwnerVault,
  updateOwnerVault,
  deleteOwnerVault,
  verifyOwnerVaultPin,
  resetOwnerVaultPin,
  replaceVaultRoles,
  createVaultItem,
  updateVaultItem,
  deleteVaultItem,
  approveManualRelease,
  listBeneficiaryVaults,
  closeVaultMemberAccess,
  respondToBeneficiaryAssignment,
  verifyBeneficiaryAccessKey,
  updateBeneficiaryTriage,
} from "./server/vault";

export {
  syncVaultProtocolState,
  submitPassingReport,
  voteOnVaultReport,
  disputeOrResetVault,
  isActiveSpaceMember,
} from "./server/protocol";

export {
  addVaultItemAttachment,
  deleteVaultItemAttachment,
  getAuthorizedVaultAttachmentFile,
  getAuthorizedVaultEvidenceFile,
  resolveSafeVaultFilePath,
  removePrivateVaultFile,
  queuePrivateVaultFiles,
  cleanupPrivateVaultFiles,
} from "./server/attachments";
