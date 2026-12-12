-- CreateTable
CREATE TABLE `CareAccessGrant` (
    `id` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `caregiverId` VARCHAR(36) NOT NULL,
    `recipientPersonId` VARCHAR(36) NULL,
    `recipientName` VARCHAR(120) NOT NULL,
    `categoriesJson` JSON NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `CareAccessGrant_spaceId_status_idx`(`spaceId`, `status`),
    INDEX `CareAccessGrant_caregiverId_idx`(`caregiverId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CarePrescription` (
    `id` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `recipientPersonId` VARCHAR(36) NULL,
    `recipientName` VARCHAR(120) NOT NULL,
    `medicine` VARCHAR(200) NOT NULL,
    `medicinesJson` JSON NULL,
    `doctor` VARCHAR(120) NULL,
    `prescribedDate` VARCHAR(20) NOT NULL,
    `notes` TEXT NULL,
    `fileName` VARCHAR(200) NULL,
    `fileUrl` VARCHAR(300) NULL,
    `sharedWithJson` JSON NULL,
    `reviewRequired` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CarePrescription_spaceId_createdAt_idx`(`spaceId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CareTask` (
    `id` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `recipientPersonId` VARCHAR(36) NULL,
    `recipientName` VARCHAR(120) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `category` VARCHAR(32) NOT NULL DEFAULT 'daily',
    `instructions` TEXT NULL,
    `startDate` VARCHAR(20) NOT NULL,
    `endDate` VARCHAR(20) NOT NULL,
    `timesJson` JSON NOT NULL,
    `recurrence` VARCHAR(20) NOT NULL DEFAULT 'daily',
    `weekdaysJson` JSON NULL,
    `assignedToUserId` VARCHAR(36) NULL,
    `reminder` VARCHAR(20) NOT NULL DEFAULT 'atTime',
    `prescriptionId` VARCHAR(36) NULL,
    `reviewRequired` BOOLEAN NOT NULL DEFAULT false,
    `cancelled` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `CareTask_spaceId_cancelled_idx`(`spaceId`, `cancelled`),
    INDEX `CareTask_assignedToUserId_idx`(`assignedToUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CareOccurrence` (
    `id` VARCHAR(36) NOT NULL,
    `taskId` VARCHAR(36) NOT NULL,
    `date` VARCHAR(20) NOT NULL,
    `time` VARCHAR(10) NOT NULL,
    `status` VARCHAR(24) NOT NULL,
    `actorUserId` VARCHAR(36) NULL,
    `confirmedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CareOccurrence_taskId_confirmedAt_idx`(`taskId`, `confirmedAt`),
    UNIQUE INDEX `CareOccurrence_taskId_date_time_key`(`taskId`, `date`, `time`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CareAccessGrant` ADD CONSTRAINT `CareAccessGrant_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CareAccessGrant` ADD CONSTRAINT `CareAccessGrant_caregiverId_fkey` FOREIGN KEY (`caregiverId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CarePrescription` ADD CONSTRAINT `CarePrescription_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CareTask` ADD CONSTRAINT `CareTask_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CareTask` ADD CONSTRAINT `CareTask_assignedToUserId_fkey` FOREIGN KEY (`assignedToUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CareTask` ADD CONSTRAINT `CareTask_prescriptionId_fkey` FOREIGN KEY (`prescriptionId`) REFERENCES `CarePrescription`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CareOccurrence` ADD CONSTRAINT `CareOccurrence_taskId_fkey` FOREIGN KEY (`taskId`) REFERENCES `CareTask`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CareOccurrence` ADD CONSTRAINT `CareOccurrence_actorUserId_fkey` FOREIGN KEY (`actorUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
