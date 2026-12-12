ALTER TABLE `UserProfile` MODIFY `visibleToFamily` BOOLEAN NOT NULL DEFAULT false;

-- Profiles created without an explicit edit keep the private default.
UPDATE `UserProfile` SET `visibleToFamily` = false WHERE `revision` = 0;
