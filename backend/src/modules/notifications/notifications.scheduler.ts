import { Injectable, Logger } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { NotificationsService } from "./notifications.service.js";

/**
 * Mỗi đêm 3 giờ (giờ Việt Nam) xóa thông báo cũ hơn 90 ngày (chốt 2026-11-30), để bảng không phình mãi.
 * `waitForCompletion`: lần trước chưa xong thì bỏ qua lần này.
 */
@Injectable()
export class NotificationsScheduler {
  private readonly logger = new Logger(NotificationsScheduler.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @Cron("0 3 * * *", {
    name: "notifications-cleanup-old",
    timeZone: "Asia/Ho_Chi_Minh",
    waitForCompletion: true,
  })
  async cleanupOld(): Promise<void> {
    try {
      const removed = await this.notificationsService.cleanupOld();
      if (removed > 0) this.logger.log(`Đã xóa ${removed} thông báo cũ hơn 90 ngày`);
    } catch (error) {
      this.logger.error(`Dọn thông báo cũ bị lỗi: ${String(error)}`);
    }
  }
}
