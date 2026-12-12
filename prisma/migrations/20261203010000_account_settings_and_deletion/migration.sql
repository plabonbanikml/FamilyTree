CREATE TABLE `UserSettings` (
    `userId` VARCHAR(36) NOT NULL,
    `familyInvitationAlerts` BOOLEAN NOT NULL DEFAULT true,
    `familyReviewAlerts` BOOLEAN NOT NULL DEFAULT true,
    `revision` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `UserSettings` ADD CONSTRAINT `UserSettings_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `Invitation` DROP FOREIGN KEY `Invitation_sentById_fkey`;
ALTER TABLE `Invitation` MODIFY `sentById` VARCHAR(36) NULL;
ALTER TABLE `Invitation` ADD CONSTRAINT `Invitation_sentById_fkey` FOREIGN KEY (`sentById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `RelationshipProposal` DROP FOREIGN KEY `RelationshipProposal_proposedById_fkey`;
ALTER TABLE `RelationshipProposal` MODIFY `proposedById` VARCHAR(36) NULL;
ALTER TABLE `RelationshipProposal` ADD CONSTRAINT `RelationshipProposal_proposedById_fkey` FOREIGN KEY (`proposedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `AuditEvent` DROP FOREIGN KEY `AuditEvent_actorId_fkey`;
ALTER TABLE `AuditEvent` MODIFY `actorId` VARCHAR(36) NULL;
ALTER TABLE `AuditEvent` ADD CONSTRAINT `AuditEvent_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
