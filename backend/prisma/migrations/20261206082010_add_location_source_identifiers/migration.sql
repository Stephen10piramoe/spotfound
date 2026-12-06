/*
  Warnings:

  - A unique constraint covering the columns `[sourceDatasetId]` on the table `Location` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[ubosCode]` on the table `Location` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `location` ADD COLUMN `sourceDatasetId` VARCHAR(20) NULL,
    ADD COLUMN `ubosCode` VARCHAR(20) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Location_sourceDatasetId_key` ON `Location`(`sourceDatasetId`);

-- CreateIndex
CREATE UNIQUE INDEX `Location_ubosCode_key` ON `Location`(`ubosCode`);
