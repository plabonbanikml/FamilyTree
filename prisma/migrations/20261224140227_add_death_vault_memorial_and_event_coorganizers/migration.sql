-- AlterTable
ALTER TABLE `familyevent` ADD COLUMN `coOrganizersJson` JSON NULL;

-- CreateTable
CREATE TABLE `DeathVault` (
    `id` VARCHAR(36) NOT NULL,
    `ownerUserId` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `title` VARCHAR(140) NOT NULL,
    `pinHash` VARCHAR(255) NULL,
    `pinFailedAttempts` INTEGER NOT NULL DEFAULT 0,
    `pinLockedUntil` DATETIME(3) NULL,
    `accessKeyHash` VARCHAR(128) NOT NULL,
    `accessKeyHint` VARCHAR(12) NOT NULL,
    `requireAccessKey` BOOLEAN NOT NULL DEFAULT false,
    `heartbeatDays` INTEGER NOT NULL DEFAULT 90,
    `lastCheckInAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `heartbeatAlertSentAt` DATETIME(3) NULL,
    `coolingDays` INTEGER NOT NULL DEFAULT 7,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `DeathVault_ownerUserId_key`(`ownerUserId`),
    INDEX `DeathVault_spaceId_idx`(`spaceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VaultRoleAssignment` (
    `id` VARCHAR(36) NOT NULL,
    `vaultId` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `role` ENUM('BENEFICIARY', 'TRUSTED_VERIFIER') NOT NULL,
    `acceptanceStatus` ENUM('PENDING', 'ACCEPTED', 'DECLINED') NOT NULL DEFAULT 'PENDING',
    `acceptedAt` DATETIME(3) NULL,
    `accessKeyVerifiedAt` DATETIME(3) NULL,
    `triageCompletedJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `VaultRoleAssignment_userId_role_idx`(`userId`, `role`),
    UNIQUE INDEX `VaultRoleAssignment_vaultId_userId_key`(`vaultId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VaultItem` (
    `id` VARCHAR(36) NOT NULL,
    `vaultId` VARCHAR(36) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `category` ENUM('LETTERS', 'WISHES', 'PROPERTY', 'FINANCIAL', 'DIGITAL', 'INSTRUCTIONS', 'MEMORIES') NOT NULL,
    `priority` ENUM('IMMEDIATE', 'ESTATE', 'KEEPSAKE') NOT NULL DEFAULT 'KEEPSAKE',
    `noteCiphertext` LONGTEXT NOT NULL,
    `noteIv` CHAR(24) NOT NULL,
    `noteAuthTag` CHAR(32) NOT NULL,
    `keyVersion` INTEGER NOT NULL DEFAULT 1,
    `releaseRule` ENUM('VERIFIED', 'DATE', 'MANUAL', 'NEVER') NOT NULL DEFAULT 'VERIFIED',
    `releaseDate` DATE NULL,
    `manualReleasedAt` DATETIME(3) NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `VaultItem_vaultId_category_idx`(`vaultId`, `category`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VaultItemRecipient` (
    `id` VARCHAR(36) NOT NULL,
    `itemId` VARCHAR(36) NOT NULL,
    `beneficiaryUserId` VARCHAR(36) NOT NULL,

    INDEX `VaultItemRecipient_beneficiaryUserId_idx`(`beneficiaryUserId`),
    UNIQUE INDEX `VaultItemRecipient_itemId_beneficiaryUserId_key`(`itemId`, `beneficiaryUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VaultAttachment` (
    `id` VARCHAR(36) NOT NULL,
    `itemId` VARCHAR(36) NOT NULL,
    `originalName` VARCHAR(200) NOT NULL,
    `mimeType` VARCHAR(64) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `storageKey` VARCHAR(120) NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `VaultAttachment_storageKey_key`(`storageKey`),
    INDEX `VaultAttachment_itemId_idx`(`itemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VaultReleaseCase` (
    `id` VARCHAR(36) NOT NULL,
    `vaultId` VARCHAR(36) NOT NULL,
    `status` ENUM('ACTIVE', 'VERIFYING', 'COOLING', 'RELEASED', 'FROZEN') NOT NULL DEFAULT 'ACTIVE',
    `reporterUserId` VARCHAR(36) NULL,
    `evidenceName` VARCHAR(200) NULL,
    `evidenceStorageKey` VARCHAR(120) NULL,
    `reportedAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NULL,
    `coolingStartsAt` DATETIME(3) NULL,
    `coolingEndsAt` DATETIME(3) NULL,
    `releasedAt` DATETIME(3) NULL,
    `disputedAt` DATETIME(3) NULL,
    `disputeReason` VARCHAR(300) NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `VaultReleaseCase_vaultId_key`(`vaultId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VaultVerificationVote` (
    `id` VARCHAR(36) NOT NULL,
    `releaseCaseId` VARCHAR(36) NOT NULL,
    `verifierUserId` VARCHAR(36) NOT NULL,
    `decision` ENUM('ACCEPTED', 'REJECTED') NOT NULL,
    `note` VARCHAR(300) NULL,
    `votedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `VaultVerificationVote_releaseCaseId_verifierUserId_key`(`releaseCaseId`, `verifierUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VaultManualReleaseVote` (
    `id` VARCHAR(36) NOT NULL,
    `itemId` VARCHAR(36) NOT NULL,
    `verifierUserId` VARCHAR(36) NOT NULL,
    `votedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `VaultManualReleaseVote_itemId_verifierUserId_key`(`itemId`, `verifierUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VaultReportCooldown` (
    `id` VARCHAR(36) NOT NULL,
    `vaultId` VARCHAR(36) NOT NULL,
    `reporterUserId` VARCHAR(36) NOT NULL,
    `cooldownUntil` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `VaultReportCooldown_vaultId_reporterUserId_key`(`vaultId`, `reporterUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VaultAuditLog` (
    `id` VARCHAR(36) NOT NULL,
    `vaultId` VARCHAR(36) NOT NULL,
    `actorUserId` VARCHAR(36) NULL,
    `actionKey` VARCHAR(80) NOT NULL,
    `detail` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `VaultAuditLog_vaultId_createdAt_idx`(`vaultId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MemorialProfile` (
    `id` VARCHAR(36) NOT NULL,
    `ownerUserId` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `displayName` VARCHAR(120) NOT NULL,
    `portraitUrl` LONGTEXT NULL,
    `epitaph` VARCHAR(240) NULL,
    `farewellHeadline` VARCHAR(200) NULL,
    `publishMemorial` BOOLEAN NOT NULL DEFAULT false,
    `autoPostToFamily` BOOLEAN NOT NULL DEFAULT false,
    `allowAiCompanion` BOOLEAN NOT NULL DEFAULT false,
    `audience` ENUM('FAMILY', 'INVITE', 'PUBLIC') NOT NULL DEFAULT 'FAMILY',
    `inviteToken` VARCHAR(64) NULL,
    `coolingDays` INTEGER NOT NULL DEFAULT 7,
    `stage` ENUM('ACTIVE', 'VERIFYING', 'COOLING', 'PUBLISHED', 'FROZEN') NOT NULL DEFAULT 'ACTIVE',
    `publishedAt` DATETIME(3) NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MemorialProfile_ownerUserId_key`(`ownerUserId`),
    UNIQUE INDEX `MemorialProfile_inviteToken_key`(`inviteToken`),
    INDEX `MemorialProfile_spaceId_stage_idx`(`spaceId`, `stage`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MemorialEntry` (
    `id` VARCHAR(36) NOT NULL,
    `profileId` VARCHAR(36) NOT NULL,
    `category` ENUM('NOTES', 'BIOGRAPHY', 'LETTERS', 'PHOTOS', 'WISDOM', 'MILESTONES') NOT NULL DEFAULT 'NOTES',
    `title` VARCHAR(160) NOT NULL,
    `year` VARCHAR(12) NULL,
    `summary` TEXT NOT NULL,
    `visibility` ENUM('PRIVATE', 'MEMORIAL') NOT NULL DEFAULT 'PRIVATE',
    `allowAi` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `MemorialEntry_profileId_visibility_idx`(`profileId`, `visibility`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MemorialMedia` (
    `id` VARCHAR(36) NOT NULL,
    `entryId` VARCHAR(36) NOT NULL,
    `kind` ENUM('IMAGE', 'VIDEO') NOT NULL,
    `fileName` VARCHAR(200) NOT NULL,
    `mimeType` VARCHAR(64) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `storageKey` VARCHAR(120) NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `MemorialMedia_storageKey_key`(`storageKey`),
    INDEX `MemorialMedia_entryId_idx`(`entryId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MemorialVerifier` (
    `id` VARCHAR(36) NOT NULL,
    `profileId` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    `appointedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `MemorialVerifier_userId_status_idx`(`userId`, `status`),
    UNIQUE INDEX `MemorialVerifier_profileId_userId_key`(`profileId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MemorialPassingReport` (
    `id` VARCHAR(36) NOT NULL,
    `profileId` VARCHAR(36) NOT NULL,
    `reporterUserId` VARCHAR(36) NULL,
    `evidenceName` VARCHAR(200) NULL,
    `evidenceStorageKey` VARCHAR(120) NULL,
    `status` ENUM('ACTIVE', 'VERIFYING', 'COOLING', 'PUBLISHED', 'FROZEN') NOT NULL DEFAULT 'ACTIVE',
    `reportedAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NULL,
    `coolingStartsAt` DATETIME(3) NULL,
    `coolingEndsAt` DATETIME(3) NULL,
    `disputedAt` DATETIME(3) NULL,
    `disputeReason` VARCHAR(300) NULL,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MemorialPassingReport_profileId_key`(`profileId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MemorialVerificationVote` (
    `id` VARCHAR(36) NOT NULL,
    `reportId` VARCHAR(36) NOT NULL,
    `verifierUserId` VARCHAR(36) NOT NULL,
    `decision` ENUM('ACCEPTED', 'REJECTED') NOT NULL,
    `note` VARCHAR(300) NULL,
    `votedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `MemorialVerificationVote_reportId_verifierUserId_key`(`reportId`, `verifierUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MemorialCandle` (
    `id` VARCHAR(36) NOT NULL,
    `profileId` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `MemorialCandle_profileId_idx`(`profileId`),
    UNIQUE INDEX `MemorialCandle_profileId_userId_key`(`profileId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MemorialTribute` (
    `id` VARCHAR(36) NOT NULL,
    `profileId` VARCHAR(36) NOT NULL,
    `authorUserId` VARCHAR(36) NOT NULL,
    `relationLabel` VARCHAR(60) NULL,
    `message` TEXT NOT NULL,
    `hiddenAt` DATETIME(3) NULL,
    `hiddenByUserId` VARCHAR(36) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `MemorialTribute_profileId_createdAt_idx`(`profileId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MemorialAuditEvent` (
    `id` VARCHAR(36) NOT NULL,
    `profileId` VARCHAR(36) NOT NULL,
    `actorUserId` VARCHAR(36) NULL,
    `actionKey` VARCHAR(80) NOT NULL,
    `detail` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `MemorialAuditEvent_profileId_createdAt_idx`(`profileId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `DeathVault` ADD CONSTRAINT `DeathVault_ownerUserId_fkey` FOREIGN KEY (`ownerUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `DeathVault` ADD CONSTRAINT `DeathVault_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultRoleAssignment` ADD CONSTRAINT `VaultRoleAssignment_vaultId_fkey` FOREIGN KEY (`vaultId`) REFERENCES `DeathVault`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultRoleAssignment` ADD CONSTRAINT `VaultRoleAssignment_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultItem` ADD CONSTRAINT `VaultItem_vaultId_fkey` FOREIGN KEY (`vaultId`) REFERENCES `DeathVault`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultItemRecipient` ADD CONSTRAINT `VaultItemRecipient_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `VaultItem`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultItemRecipient` ADD CONSTRAINT `VaultItemRecipient_beneficiaryUserId_fkey` FOREIGN KEY (`beneficiaryUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultAttachment` ADD CONSTRAINT `VaultAttachment_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `VaultItem`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultReleaseCase` ADD CONSTRAINT `VaultReleaseCase_vaultId_fkey` FOREIGN KEY (`vaultId`) REFERENCES `DeathVault`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultReleaseCase` ADD CONSTRAINT `VaultReleaseCase_reporterUserId_fkey` FOREIGN KEY (`reporterUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultVerificationVote` ADD CONSTRAINT `VaultVerificationVote_releaseCaseId_fkey` FOREIGN KEY (`releaseCaseId`) REFERENCES `VaultReleaseCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultVerificationVote` ADD CONSTRAINT `VaultVerificationVote_verifierUserId_fkey` FOREIGN KEY (`verifierUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultManualReleaseVote` ADD CONSTRAINT `VaultManualReleaseVote_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `VaultItem`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultManualReleaseVote` ADD CONSTRAINT `VaultManualReleaseVote_verifierUserId_fkey` FOREIGN KEY (`verifierUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultReportCooldown` ADD CONSTRAINT `VaultReportCooldown_vaultId_fkey` FOREIGN KEY (`vaultId`) REFERENCES `DeathVault`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultReportCooldown` ADD CONSTRAINT `VaultReportCooldown_reporterUserId_fkey` FOREIGN KEY (`reporterUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultAuditLog` ADD CONSTRAINT `VaultAuditLog_vaultId_fkey` FOREIGN KEY (`vaultId`) REFERENCES `DeathVault`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VaultAuditLog` ADD CONSTRAINT `VaultAuditLog_actorUserId_fkey` FOREIGN KEY (`actorUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialProfile` ADD CONSTRAINT `MemorialProfile_ownerUserId_fkey` FOREIGN KEY (`ownerUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialProfile` ADD CONSTRAINT `MemorialProfile_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialEntry` ADD CONSTRAINT `MemorialEntry_profileId_fkey` FOREIGN KEY (`profileId`) REFERENCES `MemorialProfile`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialMedia` ADD CONSTRAINT `MemorialMedia_entryId_fkey` FOREIGN KEY (`entryId`) REFERENCES `MemorialEntry`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialVerifier` ADD CONSTRAINT `MemorialVerifier_profileId_fkey` FOREIGN KEY (`profileId`) REFERENCES `MemorialProfile`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialVerifier` ADD CONSTRAINT `MemorialVerifier_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialPassingReport` ADD CONSTRAINT `MemorialPassingReport_profileId_fkey` FOREIGN KEY (`profileId`) REFERENCES `MemorialProfile`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialPassingReport` ADD CONSTRAINT `MemorialPassingReport_reporterUserId_fkey` FOREIGN KEY (`reporterUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialVerificationVote` ADD CONSTRAINT `MemorialVerificationVote_reportId_fkey` FOREIGN KEY (`reportId`) REFERENCES `MemorialPassingReport`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialVerificationVote` ADD CONSTRAINT `MemorialVerificationVote_verifierUserId_fkey` FOREIGN KEY (`verifierUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialCandle` ADD CONSTRAINT `MemorialCandle_profileId_fkey` FOREIGN KEY (`profileId`) REFERENCES `MemorialProfile`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialCandle` ADD CONSTRAINT `MemorialCandle_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialTribute` ADD CONSTRAINT `MemorialTribute_profileId_fkey` FOREIGN KEY (`profileId`) REFERENCES `MemorialProfile`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialTribute` ADD CONSTRAINT `MemorialTribute_authorUserId_fkey` FOREIGN KEY (`authorUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialTribute` ADD CONSTRAINT `MemorialTribute_hiddenByUserId_fkey` FOREIGN KEY (`hiddenByUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialAuditEvent` ADD CONSTRAINT `MemorialAuditEvent_profileId_fkey` FOREIGN KEY (`profileId`) REFERENCES `MemorialProfile`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MemorialAuditEvent` ADD CONSTRAINT `MemorialAuditEvent_actorUserId_fkey` FOREIGN KEY (`actorUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
