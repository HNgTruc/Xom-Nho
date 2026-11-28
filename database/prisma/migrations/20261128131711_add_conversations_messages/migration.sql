-- AlterTable
ALTER TABLE `media` ADD COLUMN `messageId` VARCHAR(191) NULL,
    MODIFY `purpose` ENUM('POST', 'AVATAR', 'COVER', 'MESSAGE') NOT NULL DEFAULT 'POST';

-- AlterTable
ALTER TABLE `user` ADD COLUMN `messagePolicy` ENUM('EVERYONE', 'FRIENDS') NOT NULL DEFAULT 'EVERYONE';

-- CreateTable
CREATE TABLE `conversation` (
    `id` VARCHAR(191) NOT NULL,
    `userLowId` VARCHAR(36) NOT NULL,
    `userHighId` VARCHAR(36) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastMessageAt` DATETIME(3) NULL,

    INDEX `conversation_userHighId_idx`(`userHighId`),
    UNIQUE INDEX `conversation_userLowId_userHighId_key`(`userLowId`, `userHighId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `conversation_member` (
    `conversationId` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `status` ENUM('ACTIVE', 'REQUEST', 'DECLINED') NOT NULL DEFAULT 'ACTIVE',
    `lastReadAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `conversation_member_userId_status_idx`(`userId`, `status`),
    PRIMARY KEY (`conversationId`, `userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `message` (
    `id` VARCHAR(191) NOT NULL,
    `conversationId` VARCHAR(191) NOT NULL,
    `senderId` VARCHAR(36) NOT NULL,
    `content` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `message_conversationId_createdAt_id_idx`(`conversationId`, `createdAt`, `id`),
    INDEX `message_senderId_idx`(`senderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `media_messageId_position_idx` ON `media`(`messageId`, `position`);

-- AddForeignKey
ALTER TABLE `media` ADD CONSTRAINT `media_messageId_fkey` FOREIGN KEY (`messageId`) REFERENCES `message`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation` ADD CONSTRAINT `conversation_userLowId_fkey` FOREIGN KEY (`userLowId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation` ADD CONSTRAINT `conversation_userHighId_fkey` FOREIGN KEY (`userHighId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation_member` ADD CONSTRAINT `conversation_member_conversationId_fkey` FOREIGN KEY (`conversationId`) REFERENCES `conversation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `conversation_member` ADD CONSTRAINT `conversation_member_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `message` ADD CONSTRAINT `message_conversationId_fkey` FOREIGN KEY (`conversationId`) REFERENCES `conversation`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `message` ADD CONSTRAINT `message_senderId_fkey` FOREIGN KEY (`senderId`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
