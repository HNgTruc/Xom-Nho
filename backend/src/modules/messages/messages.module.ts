import { Module } from "@nestjs/common";
import { FilesModule } from "../files/files.module.js";
import { FriendsModule } from "../friends/friends.module.js";
import { MESSAGE_EVENTS, NoopMessageEvents } from "./message-events.js";
import { MessagesController } from "./messages.controller.js";
import { MessagesRepository } from "./messages.repository.js";
import { MessagesService } from "./messages.service.js";

/**
 * Tin nhắn riêng (giai đoạn 4c). Cần `FriendsService` (bạn bè, chặn) và `FilesService` (xóa file khi thu hồi).
 * `MESSAGE_EVENTS` tạm là bản không phát gì; bước 4 thay bằng gateway Socket.IO.
 */
@Module({
  imports: [FriendsModule, FilesModule],
  controllers: [MessagesController],
  providers: [
    MessagesService,
    MessagesRepository,
    { provide: MESSAGE_EVENTS, useClass: NoopMessageEvents },
  ],
})
export class MessagesModule {}
