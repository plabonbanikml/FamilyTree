CREATE TABLE `UserProfile` (
  `userId` VARCHAR(36) NOT NULL,
  `bio` VARCHAR(500) NULL,
  `location` VARCHAR(120) NULL,
  `occupation` VARCHAR(120) NULL,
  `education` VARCHAR(160) NULL,
  `phone` VARCHAR(40) NULL,
  `visibleToFamily` BOOLEAN NOT NULL DEFAULT true,
  `showBirthday` BOOLEAN NOT NULL DEFAULT false,
  `showContact` BOOLEAN NOT NULL DEFAULT false,
  `revision` INTEGER NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ProfileImage` (
  `id` VARCHAR(36) NOT NULL,
  `userId` VARCHAR(36) NOT NULL,
  `kind` VARCHAR(6) NOT NULL,
  `contentType` VARCHAR(20) NOT NULL,
  `data` LONGBLOB NOT NULL,
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `ProfileImage_userId_kind_key`(`userId`, `kind`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `UserProfile` ADD CONSTRAINT `UserProfile_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `ProfileImage` ADD CONSTRAINT `ProfileImage_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
