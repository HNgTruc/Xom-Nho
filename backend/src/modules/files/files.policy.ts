import { POST_STATUSES, type PostStatus, ROLES } from "@xom-nho/api";
import type { SessionUser } from "../../common/types/session-user.js";

/** Phần của file mà policy cần, lấy từ database. */
export interface MediaAccessTarget {
  ownerId: string;
  purpose: "POST" | "AVATAR" | "COVER" | "MESSAGE";
  /** Bài đang gắn; `null` khi file mới tải lên, chưa đăng */
  post: { status: PostStatus } | null;
  /** File trong tin nhắn đã gửi: hai người của cuộc trò chuyện; `null` khi chưa gắn tin (hay không phải file tin) */
  conversationMemberIds?: readonly string[] | null;
}

/**
 * Quyền xem một ảnh, video (docs/phan-quyen.md). Route đã cần đăng nhập (ADR 0007), nên ở đây chỉ còn:
 * ảnh đại diện, ảnh bìa hồ sơ và file trong bài đã đăng thì mọi thành viên xem; còn lại chỉ người tải lên
 * và trưởng xóm.
 * File trong tin nhắn (`MESSAGE`, giai đoạn 4c): chỉ hai người trong cuộc trò chuyện; chưa gửi thì chỉ người tải
 * lên. Trưởng xóm cũng KHÔNG xem được (docs/phan-quyen.md mục tin nhắn).
 */
export const FilesPolicy = {
  canView(user: SessionUser, media: MediaAccessTarget): boolean {
    if (media.purpose === "MESSAGE") {
      return media.conversationMemberIds
        ? media.conversationMemberIds.includes(user.id)
        : user.id === media.ownerId;
    }
    if (media.purpose === "AVATAR" || media.purpose === "COVER") return true;
    if (media.post?.status === POST_STATUSES.PUBLISHED) return true;
    return user.id === media.ownerId || user.role === ROLES.ADMIN;
  },
};
