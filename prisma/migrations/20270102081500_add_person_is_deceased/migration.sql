ALTER TABLE `Person` ADD COLUMN `isDeceased` BOOLEAN NOT NULL DEFAULT false;
UPDATE `Person` SET `isDeceased` = true WHERE `deathYear` IS NOT NULL;
