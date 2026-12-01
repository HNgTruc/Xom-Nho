/**
 * Loại thông báo (`notification.type`, docs/tinh-nang.md mục 6, chốt 2026-11-30). Thích gộp theo bài: một thông
 * báo mỗi bài, có số người thích (`actorCount`).
 */
export const NOTIFICATION_TYPES = {
  /** Có người bình luận bài của mình */
  POST_COMMENT: "POST_COMMENT",
  /** Có người trả lời bình luận của mình */
  COMMENT_REPLY: "COMMENT_REPLY",
  /** Có người thích bài của mình (gộp theo bài) */
  POST_LIKE: "POST_LIKE",
  /** Có người gửi lời mời kết bạn */
  FRIEND_REQUEST: "FRIEND_REQUEST",
  /** Người mình mời đã chấp nhận */
  FRIEND_ACCEPT: "FRIEND_ACCEPT",
  /** Trưởng xóm ẩn bài của mình (kèm lý do) */
  POST_HIDDEN: "POST_HIDDEN",
  POST_RESTORED: "POST_RESTORED",
  /** Trưởng xóm ẩn bình luận của mình */
  COMMENT_HIDDEN: "COMMENT_HIDDEN",
  COMMENT_RESTORED: "COMMENT_RESTORED",
  /** Trưởng xóm xóa bài của mình, không kèm lý do (chốt 2026-12-01). Bài đã mất: tên bài ở `deletedPostLabel` */
  POST_DELETED: "POST_DELETED",
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];
