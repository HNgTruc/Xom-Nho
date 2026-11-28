import type { ConversationStatus } from "../constants/messaging.js";
import type { MediaItem } from "./media.js";
import type { UserSummary } from "./user.js";

/** `GET /conversations`: một dòng trong danh sách (docs/api.md mục "Tin nhắn riêng"). */
export interface ConversationItem {
  id: string;
  /** Người còn lại trong cuộc trò chuyện */
  other: UserSummary;
  /** Tin mới nhất; `null` khi chưa có tin (chỉ người mở mới thấy cuộc trò chuyện lúc này) */
  lastMessage: {
    /** Đầu tin (tối đa `LIMITS.MESSAGE_PREVIEW_MAX` ký tự), rỗng khi chỉ có file hay đã thu hồi */
    preview: string;
    senderId: string;
    /** ISO 8601 */
    createdAt: string;
    hasMedia: boolean;
    /** Tin đã bị người gửi thu hồi */
    deleted: boolean;
  } | null;
  /** Số tin của người kia mà mình chưa đọc */
  unreadCount: number;
  /** Trạng thái của TÔI trong cuộc trò chuyện */
  status: ConversationStatus;
}

/** `GET /conversations/:id`, `PUT /conversations/with/:userId`. */
export interface ConversationDetail {
  id: string;
  other: UserSummary;
  /** Trạng thái của TÔI: `REQUEST` thì hiện Chấp nhận / Từ chối */
  status: ConversationStatus;
  /** Gửi được tin không (chặn, người kia bị cấm, người kia đã từ chối thì không). Chỉ để ẩn ô soạn */
  canSend: boolean;
  /** Người kia đọc tới lúc nào (ISO 8601), để hiện "Đã xem"; `null` khi chưa đọc hay một bên tắt "Đã xem" */
  otherLastReadAt: string | null;
}

/** Một tin nhắn. `content` là chữ thường: hiện như văn bản, không render HTML hay Markdown. */
export interface MessageItem {
  id: string;
  conversationId: string;
  senderId: string;
  /** `null` khi chỉ gửi file hoặc tin đã thu hồi */
  content: string | null;
  /** Rỗng khi không có file hoặc tin đã thu hồi */
  media: MediaItem[];
  /** ISO 8601 */
  createdAt: string;
  /** Lúc người gửi thu hồi (ISO 8601); `null` khi còn nguyên */
  deletedAt: string | null;
}

/** `GET /conversations/:id/messages`: còn tin cũ hơn (`before`) hay mới hơn (`after`) để tải tiếp không. */
export interface MessagesMeta {
  hasMore: boolean;
}

/** `GET /conversations/unread`: số cuộc trò chuyện có tin chưa đọc ở mỗi hộp. */
export interface UnreadCounts {
  inbox: number;
  requests: number;
}
