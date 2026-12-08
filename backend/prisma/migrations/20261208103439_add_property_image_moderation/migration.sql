-- AlterTable
ALTER TABLE `propertyimage` ADD COLUMN `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'APPROVED',
    ADD COLUMN `uploadedById` VARCHAR(30) NULL;

-- CreateTable
CREATE TABLE `PropertyImageReview` (
    `id` VARCHAR(30) NOT NULL,
    `propertyImageId` VARCHAR(30) NOT NULL,
    `reviewerId` VARCHAR(30) NOT NULL,
    `decision` ENUM('APPROVED', 'REJECTED') NOT NULL,
    `comments` TEXT NULL,
    `reviewedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PropertyImageReview_propertyImageId_idx`(`propertyImageId`),
    INDEX `PropertyImageReview_reviewerId_idx`(`reviewerId`),
    INDEX `PropertyImageReview_reviewedAt_idx`(`reviewedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `PropertyImage_status_idx` ON `PropertyImage`(`status`);

-- CreateIndex
CREATE INDEX `PropertyImage_uploadedById_idx` ON `PropertyImage`(`uploadedById`);

-- AddForeignKey
ALTER TABLE `PropertyImage` ADD CONSTRAINT `PropertyImage_uploadedById_fkey` FOREIGN KEY (`uploadedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PropertyImageReview` ADD CONSTRAINT `PropertyImageReview_propertyImageId_fkey` FOREIGN KEY (`propertyImageId`) REFERENCES `PropertyImage`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PropertyImageReview` ADD CONSTRAINT `PropertyImageReview_reviewerId_fkey` FOREIGN KEY (`reviewerId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
