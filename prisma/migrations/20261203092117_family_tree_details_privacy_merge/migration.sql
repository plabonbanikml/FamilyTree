-- AlterTable
ALTER TABLE `Person` ADD COLUMN `biography` VARCHAR(500) NULL,
    ADD COLUMN `birthYear` INTEGER NULL,
    ADD COLUMN `deathYear` INTEGER NULL,
    ADD COLUMN `mergedIntoId` VARCHAR(36) NULL,
    ADD COLUMN `visibility` ENUM('FAMILY', 'RESTRICTED') NOT NULL DEFAULT 'FAMILY',
    MODIFY `status` ENUM('DRAFT', 'PUBLISHED', 'MERGED') NOT NULL DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE `Relationship` MODIFY `type` ENUM('PARENT', 'ADOPTIVE_PARENT', 'STEP_PARENT', 'PARTNER', 'GUARDIAN', 'REPORTED_SIBLING', 'REPORTED_RELATIVE') NOT NULL;

-- AlterTable
ALTER TABLE `RelationshipProposal` MODIFY `type` ENUM('PARENT', 'ADOPTIVE_PARENT', 'STEP_PARENT', 'PARTNER', 'GUARDIAN', 'REPORTED_SIBLING', 'REPORTED_RELATIVE') NOT NULL;

-- CreateIndex
CREATE INDEX `Person_spaceId_status_name_idx` ON `Person`(`spaceId`, `status`, `name`);

-- CreateIndex
CREATE INDEX `Person_spaceId_visibility_status_idx` ON `Person`(`spaceId`, `visibility`, `status`);

-- AddForeignKey
ALTER TABLE `Person` ADD CONSTRAINT `Person_spaceId_mergedIntoId_fkey` FOREIGN KEY (`spaceId`, `mergedIntoId`) REFERENCES `Person`(`spaceId`, `id`) ON DELETE CASCADE ON UPDATE CASCADE;
