import { archivedNote, POST_STATUS_NOTES, rejectedNote } from "../constants/messages.js";
import { POST_STATUSES, type PostStatus } from "../constants/statuses.js";

/**
 * Câu giải thích trạng thái của một bài chưa đăng hay đang ẩn (thẻ bài trong "bài của tôi", web và app): bị từ chối
 * hay bị trưởng xóm ẩn thì kèm lý do; trạng thái lạ (backend thêm mà client chưa biết) thì dùng câu của bản nháp.
 * Bài đã đăng: `null` (không hiện gì).
 */
export function postStatusNote(post: {
  status: PostStatus;
  rejectReason: string | null;
}): string | null {
  if (post.status === POST_STATUSES.PUBLISHED) return null;
  if (post.status === POST_STATUSES.REJECTED) return rejectedNote(post.rejectReason);
  if (post.status === POST_STATUSES.ARCHIVED) return archivedNote(post.rejectReason);
  return (
    POST_STATUS_NOTES[post.status as keyof typeof POST_STATUS_NOTES] ?? POST_STATUS_NOTES.DRAFT
  );
}

/**
 * Bài có bị trưởng xóm xử lý không (bị từ chối, hay bị ẩn kèm lý do): hộp trạng thái hiện màu `destructive` nhạt
 * thay cho màu trung tính.
 */
export function isModeratedPost(post: {
  status: PostStatus;
  rejectReason: string | null;
}): boolean {
  return (
    post.status === POST_STATUSES.REJECTED ||
    (post.status === POST_STATUSES.ARCHIVED && post.rejectReason !== null)
  );
}
