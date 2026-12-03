CREATE TABLE `Notification` (
    `id` VARCHAR(36) NOT NULL,
    `recipientId` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `kind` VARCHAR(40) NOT NULL,
    `subjectId` VARCHAR(36) NULL,
    `actionRequired` BOOLEAN NOT NULL DEFAULT false,
    `readAt` DATETIME(3) NULL,
    `resolvedAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `Notification_recipientId_createdAt_idx`(`recipientId`, `createdAt`),
    INDEX `Notification_spaceId_kind_subjectId_idx`(`spaceId`, `kind`, `subjectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `Notification` ADD CONSTRAINT `Notification_recipientId_fkey` FOREIGN KEY (`recipientId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
