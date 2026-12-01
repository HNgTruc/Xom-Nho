import type { NotificationType } from "../constants/notifications.js";
import type { UserSummary } from "./user.js";

/** Một thông báo (`GET /notifications`, sự kiện `notification:new`). Câu hiển thị: `notificationText(item)`. */
export interface NotificationItem {
  id: string;
  type: NotificationType;
  /** Người gây ra (người thích gần nhất với `POST_LIKE`); `null` khi là trưởng xóm (ẩn, hiện lại) */
  actor: UserSummary | null;
  /** Số người thích (`POST_LIKE`); loại khác là 1 */
  actorCount: number;
  /** Bài liên quan: `label` là tiêu đề, bài không tiêu đề thì là đầu nội dung */
  post: { id: string; slug: string; label: string } | null;
  /** Bình luận liên quan: `preview` là đầu nội dung */
  comment: { id: string; preview: string } | null;
  /** Lý do ẩn bài (`POST_HIDDEN`, khi bài còn đang ẩn) */
  reason: string | null;
  /** Tên bài lúc bị trưởng xóm xóa (`POST_DELETED`; khi đó `post` là `null`). Loại khác: `null` */
  deletedPostLabel: string | null;
  /** ISO 8601; `null` khi chưa đọc */
  readAt: string | null;
  /** Lần cuối có hoạt động (lượt thích mới đẩy lên), ISO 8601 */
  createdAt: string;
}

/** `GET /notifications`: còn thông báo cũ hơn để tải tiếp không. */
export interface NotificationsMeta {
  hasMore: boolean;
}

/** `GET /notifications/unread`. */
export interface NotificationUnread {
  count: number;
}
