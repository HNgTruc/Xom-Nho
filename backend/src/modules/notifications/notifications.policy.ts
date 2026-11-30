import { NOTIFICATION_TYPES, type NotificationType } from "@xom-nho/api";

/** Ai nhận thông báo khi có bình luận mới, loại gì. */
export interface CommentRecipient {
  userId: string;
  type: NotificationType;
}

/**
 * Ai nhận thông báo (docs/tinh-nang.md mục 6). Hàm thuần, không gọi database. Không ai nhận thông báo cho hành động
 * của chính mình (tự bình luận, tự thích bài mình, trưởng xóm ẩn bài của chính mình).
 */
export const NotificationsPolicy = {
  /**
   * Bình luận mới: người viết bình luận gốc nhận "trả lời" (khi đây là trả lời); chủ bài nhận "bình luận" nếu chưa
   * nhận "trả lời" (chủ bài trả lời bình luận của người khác cũng không tự nhận gì).
   */
  commentRecipients(input: {
    actorId: string;
    postAuthorId: string;
    parentAuthorId: string | null;
  }): CommentRecipient[] {
    const recipients: CommentRecipient[] = [];
    if (input.parentAuthorId && input.parentAuthorId !== input.actorId) {
      recipients.push({ userId: input.parentAuthorId, type: NOTIFICATION_TYPES.COMMENT_REPLY });
    }
    if (
      input.postAuthorId !== input.actorId &&
      !recipients.some((recipient) => recipient.userId === input.postAuthorId)
    ) {
      recipients.push({ userId: input.postAuthorId, type: NOTIFICATION_TYPES.POST_COMMENT });
    }
    return recipients;
  },

  /** Có gửi cho chủ nội dung không: không gửi khi chính họ là người làm. */
  notifiesOwner(ownerId: string, actorId: string): boolean {
    return ownerId !== actorId;
  },
};
