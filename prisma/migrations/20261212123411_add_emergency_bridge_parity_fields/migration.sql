-- AlterTable
ALTER TABLE `emergencybridgecard` ADD COLUMN `age` INTEGER NULL,
    ADD COLUMN `aiPhotoIdConsentDate` VARCHAR(20) NULL,
    ADD COLUMN `automationJson` JSON NULL,
    ADD COLUMN `conditions` VARCHAR(300) NULL,
    ADD COLUMN `contactsJson` JSON NULL;

-- AlterTable
ALTER TABLE `emergencybridgelog` ADD COLUMN `channelsJson` JSON NULL,
    ADD COLUMN `locationLabel` VARCHAR(200) NULL,
    ADD COLUMN `mapsUrl` VARCHAR(240) NULL,
    ADD COLUMN `notified` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `situation` VARCHAR(160) NULL,
    ADD COLUMN `source` VARCHAR(24) NOT NULL DEFAULT 'qr_scan';
