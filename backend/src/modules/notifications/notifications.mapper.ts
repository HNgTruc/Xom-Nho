import {
  LIMITS,
  NOTIFICATION_TYPES,
  type NotificationItem,
  POST_STATUSES,
  type UserSummary,
} from "@xom-nho/api";
import type { NotificationRow } from "./notifications.repository.js";

// Map từng trường: thêm cột vào `select` không tự lọt ra API
function toUserSummary(row: NonNullable<NotificationRow["actor"]>): UserSummary {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    image: row.image,
    avatarId: row.avatarId,
  };
}

/** Cắt chữ cho dòng xem trước, gộp khoảng trắng, thêm "…" khi dài. */
function clip(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > LIMITS.NOTIFICATION_PREVIEW_MAX
    ? `${flat.slice(0, LIMITS.NOTIFICATION_PREVIEW_MAX - 1).trimEnd()}…`
    : flat;
}

/** Tên bài hiện trong thông báo: tiêu đề, bài không tiêu đề thì đầu nội dung. */
export function postLabel(post: { title: string | null; excerpt: string }): string {
  return clip(post.title || post.excerpt);
}

export function toNotificationItem(row: NotificationRow): NotificationItem {
  const post = row.post;
  return {
    id: row.id,
    type: row.type,
    actor: row.actor ? toUserSummary(row.actor) : null,
    actorCount: row.actorCount,
    post: post ? { id: post.id, slug: post.slug, label: postLabel(post) } : null,
    comment: row.comment ? { id: row.comment.id, preview: clip(row.comment.content) } : null,
    // Lý do chỉ có nghĩa khi bài còn đang ẩn (hiện lại thì lý do đã bị xóa)
    reason:
      row.type === NOTIFICATION_TYPES.POST_HIDDEN && post?.status === POST_STATUSES.ARCHIVED
        ? post.rejectReason
        : null,
    deletedPostLabel: row.type === NOTIFICATION_TYPES.POST_DELETED ? row.postLabel : null,
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.activityAt.toISOString(),
  };
}
