/**
 * Sự kiện Socket.IO (ADR 0006, docs/api.md mục "Sự kiện thời gian thực"). Server chỉ đẩy sự kiện; gửi tin, đọc tin
 * vẫn qua REST. Client chỉ gửi lên một sự kiện: `typing`.
 */
export const REALTIME_EVENTS = {
  MESSAGE_NEW: "message:new",
  MESSAGE_DELETED: "message:deleted",
  MESSAGE_READ: "message:read",
  TYPING: "typing",
  NOTIFICATION_NEW: "notification:new",
} as const;

export type RealtimeEvent = (typeof REALTIME_EVENTS)[keyof typeof REALTIME_EVENTS];

/** Mốc thời gian dùng chung cho server và client. */
export const REALTIME_TIMING = {
  /** Token nối socket sống bao lâu (giây): client lấy token ngay trước khi nối, mỗi lần nối lại lấy token mới */
  TOKEN_TTL_SECONDS: 60,
  /** Client gửi `typing` cách nhau ít nhất chừng này (server bỏ qua nếu dày hơn) */
  TYPING_THROTTLE_MS: 2000,
  /** Không nhận thêm `typing` trong chừng này thì client tắt "đang gõ" */
  TYPING_TIMEOUT_MS: 4000,
} as const;
