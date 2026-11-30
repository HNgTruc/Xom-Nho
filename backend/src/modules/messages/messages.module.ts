import { Module } from "@nestjs/common";
import { FilesModule } from "../files/files.module.js";
import { FriendsModule } from "../friends/friends.module.js";
import { RealtimeModule } from "../realtime/realtime.module.js";
import { MESSAGE_EVENTS, SocketMessageEvents } from "./message-events.js";
import { MessagesController } from "./messages.controller.js";
import { MessagesGateway } from "./messages.gateway.js";
import { MessagesRepository } from "./messages.repository.js";
import { MessagesService } from "./messages.service.js";

/**
 * Tin nhắn riêng (giai đoạn 4c). Cần `FriendsService` (bạn bè, chặn), `FilesService` (xóa file khi thu hồi) và
 * `RealtimeService` (đẩy sự kiện Socket.IO, ADR 0006).
 */
@Module({
  imports: [FriendsModule, FilesModule, RealtimeModule],
  controllers: [MessagesController],
  providers: [
    MessagesService,
    MessagesRepository,
    MessagesGateway,
    { provide: MESSAGE_EVENTS, useClass: SocketMessageEvents },
  ],
})
export class MessagesModule {}
