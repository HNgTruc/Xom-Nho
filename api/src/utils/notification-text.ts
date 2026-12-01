import { NOTIFICATION_TYPES } from "../constants/notifications.js";
import type { NotificationItem } from "../types/notification.js";

const inPost = (item: NotificationItem) => (item.post ? ` trong bài "${item.post.label}"` : "");
const ofPost = (item: NotificationItem) => (item.post ? ` "${item.post.label}"` : "");

/**
 * Câu hiển thị của một thông báo (web, mobile dùng chung). Giao diện in đậm `actorName` rồi nối `text`.
 * `actorName` là `null` với thông báo của trưởng xóm: `text` đã đủ câu.
 */
export function notificationText(item: NotificationItem): {
  actorName: string | null;
  text: string;
} {
  const name = item.actor?.name ?? null;
  switch (item.type) {
    case NOTIFICATION_TYPES.POST_COMMENT:
      return { actorName: name, text: `đã bình luận bài của bạn${ofPost(item)}.` };
    case NOTIFICATION_TYPES.COMMENT_REPLY:
      return { actorName: name, text: `đã trả lời bình luận của bạn${inPost(item)}.` };
    case NOTIFICATION_TYPES.POST_LIKE: {
      const others = item.actorCount - 1;
      const and = others > 0 ? `và ${others} người khác ` : "";
      return { actorName: name, text: `${and}đã thích bài của bạn${ofPost(item)}.` };
    }
    case NOTIFICATION_TYPES.FRIEND_REQUEST:
      return { actorName: name, text: "đã gửi lời mời kết bạn." };
    case NOTIFICATION_TYPES.FRIEND_ACCEPT:
      return { actorName: name, text: "đã chấp nhận lời mời kết bạn của bạn." };
    case NOTIFICATION_TYPES.POST_HIDDEN: {
      const reason = item.reason ? ` Lý do: ${item.reason}` : "";
      return { actorName: null, text: `Trưởng xóm đã ẩn bài của bạn${ofPost(item)}.${reason}` };
    }
    case NOTIFICATION_TYPES.POST_RESTORED:
      return { actorName: null, text: `Trưởng xóm đã hiện lại bài của bạn${ofPost(item)}.` };
    case NOTIFICATION_TYPES.COMMENT_HIDDEN:
      return { actorName: null, text: `Trưởng xóm đã ẩn một bình luận của bạn${inPost(item)}.` };
    case NOTIFICATION_TYPES.COMMENT_RESTORED:
      return {
        actorName: null,
        text: `Trưởng xóm đã hiện lại bình luận của bạn${inPost(item)}.`,
      };
    case NOTIFICATION_TYPES.POST_DELETED: {
      const label = item.deletedPostLabel ? ` "${item.deletedPostLabel}"` : "";
      return { actorName: null, text: `Trưởng xóm đã xóa bài của bạn${label}.` };
    }
    default:
      // Loại mới mà bản app đã cài chưa biết (docs/api.md, "Quy tắc thay đổi API v1"): câu chung, không lỗi
      return { actorName: null, text: "Bạn có một thông báo mới." };
  }
}
