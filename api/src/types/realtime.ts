import type { REALTIME_EVENTS } from "../constants/realtime.js";
import type { MessageItem } from "./message.js";
import type { NotificationItem } from "./notification.js";

/** `POST /realtime/token`: token ngắn hạn để nối Socket.IO (`io(url, { auth: { token } })`), chốt 2026-11-30. */
export interface RealtimeToken {
  token: string;
  /** ISO 8601 */
  expiresAt: string;
}

/** Dữ liệu từng sự kiện server gửi xuống (docs/api.md mục "Sự kiện thời gian thực"). */
export interface ServerToClientPayloads {
  [REALTIME_EVENTS.MESSAGE_NEW]: { conversationId: string; message: MessageItem };
  [REALTIME_EVENTS.MESSAGE_DELETED]: { conversationId: string; messageId: string };
  /** `readAt` ISO 8601. Không gửi khi một trong hai người tắt "Đã xem" */
  [REALTIME_EVENTS.MESSAGE_READ]: { conversationId: string; userId: string; readAt: string };
  /** Người kia đang gõ; client tự tắt sau `REALTIME_TIMING.TYPING_TIMEOUT_MS` */
  [REALTIME_EVENTS.TYPING]: { conversationId: string; userId: string };
  /** Thông báo mới hoặc thông báo gộp vừa có thêm lượt thích; `unreadCount` là số chưa đọc sau khi thêm */
  [REALTIME_EVENTS.NOTIFICATION_NEW]: { notification: NotificationItem; unreadCount: number };
}

/** Dữ liệu client gửi lên. */
export interface ClientToServerPayloads {
  [REALTIME_EVENTS.TYPING]: { conversationId: string };
}

/** Kiểu cho `socket.io-client`: `const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(...)`. */
export type ServerToClientEvents = {
  [E in keyof ServerToClientPayloads]: (payload: ServerToClientPayloads[E]) => void;
};

export type ClientToServerEvents = {
  [E in keyof ClientToServerPayloads]: (payload: ClientToServerPayloads[E]) => void;
};
