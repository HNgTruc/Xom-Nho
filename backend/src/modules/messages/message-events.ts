import type { MessageItem } from "@xom-nho/api";

/** Token để `MessagesService` nhận nơi phát sự kiện: bước 4 thay bằng gateway Socket.IO (ADR 0006). */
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
}

/** Chưa có gateway (bước 3): không phát gì. REST vẫn đủ dùng, client gọi lại để lấy tin mới. */
export class NoopMessageEvents implements MessageEvents {
  messageCreated(): void {}
  messageDeleted(): void {}
  messageRead(): void {}
}
