import { Module } from "@nestjs/common";
import { RealtimeController } from "./realtime.controller.js";
import { RealtimeGateway } from "./realtime.gateway.js";
import { RealtimeRepository } from "./realtime.repository.js";
import { RealtimeService } from "./realtime.service.js";

/**
 * Kết nối thời gian thực (ADR 0006): cấp token, xác thực bắt tay, phòng theo người, phát sự kiện. Module tính năng
 * (tin nhắn, thông báo, thành viên) import module này và gọi `RealtimeService`.
 */
@Module({
  controllers: [RealtimeController],
  providers: [RealtimeService, RealtimeRepository, RealtimeGateway],
  exports: [RealtimeService],
})
export class RealtimeModule {}
