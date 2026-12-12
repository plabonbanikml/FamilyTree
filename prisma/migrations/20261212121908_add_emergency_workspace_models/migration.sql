-- AlterTable
ALTER TABLE `emergencyalert` ADD COLUMN `affectedMemberName` VARCHAR(120) NULL,
    ADD COLUMN `coordinatorsJson` JSON NULL,
    ADD COLUMN `resolutionSummary` TEXT NULL,
    ADD COLUMN `urgencyScore` INTEGER NOT NULL DEFAULT 10,
    ADD COLUMN `visibility` VARCHAR(24) NOT NULL DEFAULT 'family';

-- CreateTable
CREATE TABLE `EmergencySlot` (
    `id` VARCHAR(36) NOT NULL,
    `alertId` VARCHAR(36) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `startAt` DATETIME(3) NOT NULL,
    `endAt` DATETIME(3) NOT NULL,
    `location` VARCHAR(200) NULL,
    `instructions` TEXT NULL,
    `capacity` INTEGER NOT NULL DEFAULT 1,
    `status` VARCHAR(16) NOT NULL DEFAULT 'open',
    `volunteersJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EmergencySlot_alertId_startAt_idx`(`alertId`, `startAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EmergencyUpdate` (
    `id` VARCHAR(36) NOT NULL,
    `alertId` VARCHAR(36) NOT NULL,
    `authorId` VARCHAR(36) NOT NULL,
    `text` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EmergencyUpdate_alertId_createdAt_idx`(`alertId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EmergencyComment` (
    `id` VARCHAR(36) NOT NULL,
    `alertId` VARCHAR(36) NOT NULL,
    `authorId` VARCHAR(36) NOT NULL,
    `text` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EmergencyComment_alertId_createdAt_idx`(`alertId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EmergencyAssignmentRequest` (
    `id` VARCHAR(36) NOT NULL,
    `alertId` VARCHAR(36) NOT NULL,
    `itemId` VARCHAR(36) NOT NULL,
    `kind` VARCHAR(16) NOT NULL,
    `targetName` VARCHAR(120) NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'pending',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EmergencyAssignmentRequest_alertId_status_idx`(`alertId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `EmergencySlot` ADD CONSTRAINT `EmergencySlot_alertId_fkey` FOREIGN KEY (`alertId`) REFERENCES `EmergencyAlert`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyUpdate` ADD CONSTRAINT `EmergencyUpdate_alertId_fkey` FOREIGN KEY (`alertId`) REFERENCES `EmergencyAlert`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyUpdate` ADD CONSTRAINT `EmergencyUpdate_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyComment` ADD CONSTRAINT `EmergencyComment_alertId_fkey` FOREIGN KEY (`alertId`) REFERENCES `EmergencyAlert`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyComment` ADD CONSTRAINT `EmergencyComment_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyAssignmentRequest` ADD CONSTRAINT `EmergencyAssignmentRequest_alertId_fkey` FOREIGN KEY (`alertId`) REFERENCES `EmergencyAlert`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
