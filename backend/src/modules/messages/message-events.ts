import { Injectable } from "@nestjs/common";
import { type MessageItem, REALTIME_EVENTS } from "@xom-nho/api";
import { RealtimeService } from "../realtime/realtime.service.js";

/** Token để `MessagesService` nhận nơi phát sự kiện (test đơn vị thay bằng bản giả). */
export const MESSAGE_EVENTS = Symbol("MESSAGE_EVENTS");

/**
 * Đẩy sự kiện tới người dùng (docs/api.md mục "Sự kiện thời gian thực"). Service chỉ gọi sau khi đã ghi database
 * xong; phát lỗi hay không có ai nghe thì không ảnh hưởng kết quả REST (client tải bù khi nối lại).
 */
export interface MessageEvents {
  /** `message:new` tới cả hai người (người gửi cũng nhận, để các tab khác của họ cập nhật) */
  messageCreated(
    userIds: readonly string[],
    payload: { conversationId: string; message: MessageItem },
  ): void;
  /** `message:deleted` tới cả hai người khi người gửi thu hồi */
  messageDeleted(
    userIds: readonly string[],
    payload: { conversationId: string; messageId: string },
  ): void;
  /** `message:read` tới người kia; không gọi khi một bên tắt "Đã xem" */
  messageRead(
    userIds: readonly string[],
    payload: { conversationId: string; userId: string; readAt: string },
  ): void;
  /** `typing` tới người kia */
  typing(userIds: readonly string[], payload: { conversationId: string; userId: string }): void;
}

/** Phát qua Socket.IO (ADR 0006). */
@Injectable()
export class SocketMessageEvents implements MessageEvents {
  constructor(private readonly realtime: RealtimeService) {}

  messageCreated(
    userIds: readonly string[],
    payload: { conversationId: string; message: MessageItem },
  ): void {
    this.realtime.emit(userIds, REALTIME_EVENTS.MESSAGE_NEW, payload);
  }

  messageDeleted(
    userIds: readonly string[],
    payload: { conversationId: string; messageId: string },
  ): void {
    this.realtime.emit(userIds, REALTIME_EVENTS.MESSAGE_DELETED, payload);
  }

  messageRead(
    userIds: readonly string[],
    payload: { conversationId: string; userId: string; readAt: string },
  ): void {
    this.realtime.emit(userIds, REALTIME_EVENTS.MESSAGE_READ, payload);
  }

  typing(userIds: readonly string[], payload: { conversationId: string; userId: string }): void {
    this.realtime.emit(userIds, REALTIME_EVENTS.TYPING, payload);
  }
}
