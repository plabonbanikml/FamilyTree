-- AlterTable
ALTER TABLE `Person` ADD COLUMN `createdById` VARCHAR(36) NULL;

-- CreateIndex
CREATE INDEX `Person_createdById_idx` ON `Person`(`createdById`);

-- AddForeignKey
ALTER TABLE `Person` ADD CONSTRAINT `Person_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
