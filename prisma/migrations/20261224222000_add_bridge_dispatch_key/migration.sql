ALTER TABLE `EmergencyBridgeLog`
ADD COLUMN `dispatchKey` VARCHAR(80) NULL;

CREATE UNIQUE INDEX `EmergencyBridgeLog_dispatchKey_key`
ON `EmergencyBridgeLog`(`dispatchKey`);
