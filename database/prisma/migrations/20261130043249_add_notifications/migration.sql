-- CreateTable
CREATE TABLE `notification` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `type` ENUM('POST_COMMENT', 'COMMENT_REPLY', 'POST_LIKE', 'FRIEND_REQUEST', 'FRIEND_ACCEPT', 'POST_HIDDEN', 'POST_RESTORED', 'COMMENT_HIDDEN', 'COMMENT_RESTORED') NOT NULL,
    `actorId` VARCHAR(36) NULL,
    `actorCount` INTEGER NOT NULL DEFAULT 1,
    `postId` VARCHAR(191) NULL,
    `commentId` VARCHAR(191) NULL,
    `groupKey` VARCHAR(80) NULL,
    `readAt` DATETIME(3) NULL,
    `activityAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notification_userId_activityAt_idx`(`userId`, `activityAt` DESC),
    INDEX `notification_userId_readAt_idx`(`userId`, `readAt`),
    INDEX `notification_activityAt_idx`(`activityAt`),
    UNIQUE INDEX `notification_userId_groupKey_key`(`userId`, `groupKey`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `notification` ADD CONSTRAINT `notification_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notification` ADD CONSTRAINT `notification_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notification` ADD CONSTRAINT `notification_postId_fkey` FOREIGN KEY (`postId`) REFERENCES `post`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notification` ADD CONSTRAINT `notification_commentId_fkey` FOREIGN KEY (`commentId`) REFERENCES `comment`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
