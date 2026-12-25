-- AlterTable
ALTER TABLE `emergencybridgecard` ADD COLUMN `photoReferenceStorageKey` VARCHAR(120) NULL;

-- CreateTable
CREATE TABLE `UserTotp` (
    `userId` VARCHAR(36) NOT NULL,
    `secretCiphertext` TEXT NOT NULL,
    `secretIv` CHAR(24) NOT NULL,
    `secretAuthTag` CHAR(32) NOT NULL,
    `enabled` BOOLEAN NOT NULL DEFAULT false,
    `lastUsedStep` INTEGER NULL,
    `verifiedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `UserRecoveryCode` (
    `id` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `codeHash` CHAR(64) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `UserRecoveryCode_userId_usedAt_idx`(`userId`, `usedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RtcRoomPeer` (
    `id` VARCHAR(36) NOT NULL,
    `threadId` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `audioEnabled` BOOLEAN NOT NULL DEFAULT true,
    `videoEnabled` BOOLEAN NOT NULL DEFAULT false,
    `joinedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RtcRoomPeer_threadId_lastSeenAt_idx`(`threadId`, `lastSeenAt`),
    UNIQUE INDEX `RtcRoomPeer_threadId_userId_key`(`threadId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RtcSignal` (
    `id` VARCHAR(36) NOT NULL,
    `threadId` VARCHAR(36) NOT NULL,
    `fromUserId` VARCHAR(36) NOT NULL,
    `toUserId` VARCHAR(36) NOT NULL,
    `kind` VARCHAR(16) NOT NULL,
    `payloadJson` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `consumedAt` DATETIME(3) NULL,

    INDEX `RtcSignal_threadId_toUserId_consumedAt_createdAt_idx`(`threadId`, `toUserId`, `consumedAt`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `UserTotp` ADD CONSTRAINT `UserTotp_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserRecoveryCode` ADD CONSTRAINT `UserRecoveryCode_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RtcRoomPeer` ADD CONSTRAINT `RtcRoomPeer_threadId_fkey` FOREIGN KEY (`threadId`) REFERENCES `ChatThread`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RtcRoomPeer` ADD CONSTRAINT `RtcRoomPeer_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RtcSignal` ADD CONSTRAINT `RtcSignal_threadId_fkey` FOREIGN KEY (`threadId`) REFERENCES `ChatThread`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RtcSignal` ADD CONSTRAINT `RtcSignal_fromUserId_fkey` FOREIGN KEY (`fromUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RtcSignal` ADD CONSTRAINT `RtcSignal_toUserId_fkey` FOREIGN KEY (`toUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
