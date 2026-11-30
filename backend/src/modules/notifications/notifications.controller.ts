import { Controller, Get, Param, Put, Query } from "@nestjs/common";
import {
  type ListNotificationsQuery,
  listNotificationsQuerySchema,
  type NotificationUnread,
} from "@xom-nho/api";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe.js";
import type { SessionUser } from "../../common/types/session-user.js";
import { type NotificationsPage, NotificationsService } from "./notifications.service.js";

/**
 * Thông báo của người đang đăng nhập (docs/api.md mục "Thông báo"). Route cụ thể (`unread`, `read`) khai báo trước
 * `:id`.
 */
@Controller("notifications")
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(
    @CurrentUser() user: SessionUser,
    @Query(new ZodValidationPipe(listNotificationsQuerySchema)) query: ListNotificationsQuery,
  ): Promise<NotificationsPage> {
    return this.notificationsService.list(user, query);
  }

  @Get("unread")
  unread(@CurrentUser() user: SessionUser): Promise<NotificationUnread> {
    return this.notificationsService.unread(user);
  }

  @Put("read")
  markAllRead(@CurrentUser() user: SessionUser): Promise<null> {
    return this.notificationsService.markAllRead(user);
  }

  @Put(":id/read")
  markRead(@CurrentUser() user: SessionUser, @Param("id") id: string): Promise<null> {
    return this.notificationsService.markRead(user, id);
  }
}
