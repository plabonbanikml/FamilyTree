-- AlterTable
ALTER TABLE `chatmessage` ADD COLUMN `isKeepsake` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `kind` VARCHAR(16) NOT NULL DEFAULT 'text';

-- AlterTable
ALTER TABLE `chatthread` ADD COLUMN `roomMediaUrl` VARCHAR(500) NULL,
    ADD COLUMN `roomMode` VARCHAR(16) NULL;

-- AlterTable
ALTER TABLE `emergencybridgecard` ADD COLUMN `aiPhotoIdEnabled` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `familyevent` ADD COLUMN `coverUrl` LONGTEXT NULL,
    ADD COLUMN `photosJson` JSON NULL;

-- AlterTable
ALTER TABLE `socialpost` ADD COLUMN `imageUrl` LONGTEXT NULL,
    ADD COLUMN `sharedFromPostId` VARCHAR(36) NULL,
    ADD COLUMN `sharedToProfile` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `userprofile` ADD COLUMN `kycVerified` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `trustPoints` INTEGER NOT NULL DEFAULT 30,
    ADD COLUMN `verifiedTier` VARCHAR(16) NOT NULL DEFAULT 'none';

-- CreateTable
CREATE TABLE `CelebrationWish` (
    `id` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `fromUserId` VARCHAR(36) NOT NULL,
    `targetPersonId` VARCHAR(36) NULL,
    `targetName` VARCHAR(120) NOT NULL,
    `kind` VARCHAR(24) NOT NULL DEFAULT 'birthday',
    `message` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CelebrationWish_spaceId_createdAt_idx`(`spaceId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CelebrationWish` ADD CONSTRAINT `CelebrationWish_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CelebrationWish` ADD CONSTRAINT `CelebrationWish_fromUserId_fkey` FOREIGN KEY (`fromUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
