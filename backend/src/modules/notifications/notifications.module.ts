import { Module } from "@nestjs/common";
import { RealtimeModule } from "../realtime/realtime.module.js";
import { NotificationsController } from "./notifications.controller.js";
import { NotificationsRepository } from "./notifications.repository.js";
import { NotificationsScheduler } from "./notifications.scheduler.js";
import { NotificationsService } from "./notifications.service.js";

/**
 * Thông báo (giai đoạn 4c). Bình luận, bài viết, bạn bè import module này và gọi `NotificationsService` sau khi ghi
 * xong; module này chỉ phụ thuộc `RealtimeModule` (đẩy `notification:new`), không import ngược lại module nào.
 */
@Module({
  imports: [RealtimeModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsRepository, NotificationsScheduler],
  exports: [NotificationsService],
})
export class NotificationsModule {}
