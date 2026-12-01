import { NOTIFICATION_TYPES, type NotificationItem } from "@xom-nho/api";

/**
 * Bấm thông báo thì mở đâu (docs/tinh-nang.md mục 6): bài (tới khối bình luận nếu là bình luận), trang lời mời kết
 * bạn, hồ sơ người vừa chấp nhận. Thiếu dữ liệu (bài đã bị xóa) thì về trang chủ. Trưởng xóm xóa bài: không có
 * chỗ nào để mở (`null`), bấm chỉ đánh dấu đã đọc.
 */
export function notificationHref(item: NotificationItem): string | null {
  const post = item.post ? `/bai-viet/${encodeURIComponent(item.post.slug)}` : null;
  switch (item.type) {
    case NOTIFICATION_TYPES.POST_COMMENT:
    case NOTIFICATION_TYPES.COMMENT_REPLY:
    case NOTIFICATION_TYPES.COMMENT_HIDDEN:
    case NOTIFICATION_TYPES.COMMENT_RESTORED:
      return post ? `${post}#binh-luan` : "/";
    case NOTIFICATION_TYPES.POST_LIKE:
    case NOTIFICATION_TYPES.POST_HIDDEN:
    case NOTIFICATION_TYPES.POST_RESTORED:
      return post ?? "/";
    case NOTIFICATION_TYPES.FRIEND_REQUEST:
      return "/ban-be?tab=loi-moi";
    case NOTIFICATION_TYPES.FRIEND_ACCEPT:
      return item.actor?.username ? `/u/${item.actor.username}` : "/ban-be";
    case NOTIFICATION_TYPES.POST_DELETED:
      return null;
  }
}
