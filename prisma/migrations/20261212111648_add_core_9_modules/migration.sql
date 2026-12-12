-- AlterTable
ALTER TABLE `chatthread` MODIFY `kind` ENUM('DIRECT', 'GROUP', 'ROOM') NOT NULL;

-- AlterTable
ALTER TABLE `person` ADD COLUMN `gender` VARCHAR(16) NULL;

-- CreateTable
CREATE TABLE `FamilyEvent` (
    `id` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `organizerId` VARCHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `category` VARCHAR(32) NOT NULL DEFAULT 'gathering',
    `mode` VARCHAR(16) NOT NULL DEFAULT 'simple',
    `description` TEXT NULL,
    `startAt` DATETIME(3) NOT NULL,
    `endAt` DATETIME(3) NOT NULL,
    `location` VARCHAR(200) NULL,
    `allDay` BOOLEAN NOT NULL DEFAULT false,
    `visibility` VARCHAR(24) NOT NULL DEFAULT 'family',
    `reminder` VARCHAR(24) NOT NULL DEFAULT '1day',
    `recurrence` VARCHAR(24) NOT NULL DEFAULT 'none',
    `budget` INTEGER NOT NULL DEFAULT 0,
    `agendaJson` JSON NULL,
    `announcementsJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `FamilyEvent_spaceId_startAt_idx`(`spaceId`, `startAt`),
    INDEX `FamilyEvent_organizerId_idx`(`organizerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EventGuest` (
    `id` VARCHAR(36) NOT NULL,
    `eventId` VARCHAR(36) NOT NULL,
    `personId` VARCHAR(36) NULL,
    `userId` VARCHAR(36) NULL,
    `guestName` VARCHAR(120) NOT NULL,
    `rsvp` VARCHAR(16) NOT NULL DEFAULT 'awaiting',
    `partySize` INTEGER NOT NULL DEFAULT 1,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `EventGuest_eventId_rsvp_idx`(`eventId`, `rsvp`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EventTask` (
    `id` VARCHAR(36) NOT NULL,
    `eventId` VARCHAR(36) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `assigneeName` VARCHAR(120) NOT NULL,
    `dueDate` VARCHAR(16) NULL,
    `priority` VARCHAR(16) NOT NULL DEFAULT 'medium',
    `done` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EventTask_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EventExpense` (
    `id` VARCHAR(36) NOT NULL,
    `eventId` VARCHAR(36) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `category` VARCHAR(32) NOT NULL DEFAULT 'other',
    `amount` INTEGER NOT NULL,
    `paidByName` VARCHAR(120) NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'pending',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EventExpense_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EventContribution` (
    `id` VARCHAR(36) NOT NULL,
    `eventId` VARCHAR(36) NOT NULL,
    `memberName` VARCHAR(120) NOT NULL,
    `amount` INTEGER NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'pending',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EventContribution_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EventPoll` (
    `id` VARCHAR(36) NOT NULL,
    `eventId` VARCHAR(36) NOT NULL,
    `question` VARCHAR(240) NOT NULL,
    `optionsJson` JSON NOT NULL,
    `voterIdsJson` JSON NOT NULL,
    `closed` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EventPoll_eventId_idx`(`eventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EventComment` (
    `id` VARCHAR(36) NOT NULL,
    `eventId` VARCHAR(36) NOT NULL,
    `authorId` VARCHAR(36) NOT NULL,
    `text` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EventComment_eventId_createdAt_idx`(`eventId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SocialPost` (
    `id` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `authorId` VARCHAR(36) NOT NULL,
    `content` TEXT NOT NULL,
    `category` VARCHAR(32) NOT NULL DEFAULT 'family',
    `visibility` VARCHAR(24) NOT NULL DEFAULT 'family',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SocialPost_spaceId_createdAt_idx`(`spaceId`, `createdAt`),
    INDEX `SocialPost_authorId_idx`(`authorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SocialComment` (
    `id` VARCHAR(36) NOT NULL,
    `postId` VARCHAR(36) NOT NULL,
    `authorId` VARCHAR(36) NOT NULL,
    `text` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SocialComment_postId_createdAt_idx`(`postId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SocialReaction` (
    `id` VARCHAR(36) NOT NULL,
    `postId` VARCHAR(36) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `kind` VARCHAR(16) NOT NULL DEFAULT 'heart',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `SocialReaction_postId_userId_key`(`postId`, `userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `FriendConnection` (
    `id` VARCHAR(36) NOT NULL,
    `requesterId` VARCHAR(36) NOT NULL,
    `addresseeId` VARCHAR(36) NOT NULL,
    `status` ENUM('PENDING', 'ACCEPTED', 'DECLINED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `FriendConnection_addresseeId_status_idx`(`addresseeId`, `status`),
    UNIQUE INDEX `FriendConnection_requesterId_addresseeId_key`(`requesterId`, `addresseeId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EmergencyAlert` (
    `id` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `authorId` VARCHAR(36) NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `category` VARCHAR(32) NOT NULL DEFAULT 'hospital',
    `priority` VARCHAR(16) NOT NULL DEFAULT 'urgent',
    `lifecycle` VARCHAR(16) NOT NULL DEFAULT 'active',
    `description` TEXT NOT NULL,
    `location` VARCHAR(200) NULL,
    `bloodGroup` VARCHAR(12) NULL,
    `contactPhone` VARCHAR(40) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `EmergencyAlert_spaceId_lifecycle_createdAt_idx`(`spaceId`, `lifecycle`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EmergencyTask` (
    `id` VARCHAR(36) NOT NULL,
    `alertId` VARCHAR(36) NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'open',
    `volunteerId` VARCHAR(36) NULL,
    `volunteerName` VARCHAR(120) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EmergencyTask_alertId_idx`(`alertId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EmergencyBridgeCard` (
    `id` VARCHAR(36) NOT NULL,
    `spaceId` VARCHAR(36) NOT NULL,
    `ownerUserId` VARCHAR(36) NOT NULL,
    `personName` VARCHAR(120) NOT NULL,
    `relationLabel` VARCHAR(60) NOT NULL DEFAULT 'Self',
    `token` VARCHAR(64) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `bloodGroup` VARCHAR(12) NULL,
    `allergies` VARCHAR(300) NULL,
    `medications` VARCHAR(300) NULL,
    `medicalNotes` TEXT NULL,
    `emergencyContactName` VARCHAR(120) NOT NULL,
    `emergencyContactPhone` VARCHAR(40) NOT NULL,
    `visibilityJson` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `EmergencyBridgeCard_token_key`(`token`),
    INDEX `EmergencyBridgeCard_spaceId_idx`(`spaceId`),
    INDEX `EmergencyBridgeCard_ownerUserId_idx`(`ownerUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EmergencyBridgeLog` (
    `id` VARCHAR(36) NOT NULL,
    `cardId` VARCHAR(36) NOT NULL,
    `eventType` VARCHAR(40) NOT NULL,
    `latitude` DOUBLE NULL,
    `longitude` DOUBLE NULL,
    `accuracyMeters` DOUBLE NULL,
    `responderNote` VARCHAR(300) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EmergencyBridgeLog_cardId_createdAt_idx`(`cardId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `FamilyEvent` ADD CONSTRAINT `FamilyEvent_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FamilyEvent` ADD CONSTRAINT `FamilyEvent_organizerId_fkey` FOREIGN KEY (`organizerId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EventGuest` ADD CONSTRAINT `EventGuest_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `FamilyEvent`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EventTask` ADD CONSTRAINT `EventTask_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `FamilyEvent`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EventExpense` ADD CONSTRAINT `EventExpense_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `FamilyEvent`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EventContribution` ADD CONSTRAINT `EventContribution_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `FamilyEvent`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EventPoll` ADD CONSTRAINT `EventPoll_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `FamilyEvent`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EventComment` ADD CONSTRAINT `EventComment_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `FamilyEvent`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EventComment` ADD CONSTRAINT `EventComment_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SocialPost` ADD CONSTRAINT `SocialPost_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SocialPost` ADD CONSTRAINT `SocialPost_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SocialComment` ADD CONSTRAINT `SocialComment_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `SocialPost`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SocialComment` ADD CONSTRAINT `SocialComment_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SocialReaction` ADD CONSTRAINT `SocialReaction_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `SocialPost`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SocialReaction` ADD CONSTRAINT `SocialReaction_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FriendConnection` ADD CONSTRAINT `FriendConnection_requesterId_fkey` FOREIGN KEY (`requesterId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FriendConnection` ADD CONSTRAINT `FriendConnection_addresseeId_fkey` FOREIGN KEY (`addresseeId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyAlert` ADD CONSTRAINT `EmergencyAlert_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyAlert` ADD CONSTRAINT `EmergencyAlert_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyTask` ADD CONSTRAINT `EmergencyTask_alertId_fkey` FOREIGN KEY (`alertId`) REFERENCES `EmergencyAlert`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyBridgeCard` ADD CONSTRAINT `EmergencyBridgeCard_spaceId_fkey` FOREIGN KEY (`spaceId`) REFERENCES `FamilySpace`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyBridgeCard` ADD CONSTRAINT `EmergencyBridgeCard_ownerUserId_fkey` FOREIGN KEY (`ownerUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EmergencyBridgeLog` ADD CONSTRAINT `EmergencyBridgeLog_cardId_fkey` FOREIGN KEY (`cardId`) REFERENCES `EmergencyBridgeCard`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
