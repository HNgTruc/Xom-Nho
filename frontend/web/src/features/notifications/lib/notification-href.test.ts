import type { NotificationItem } from "@xom-nho/api";
import { describe, expect, it } from "vitest";
import { notificationHref } from "./notification-href";

function item(patch: Partial<NotificationItem>): NotificationItem {
  return {
    id: "n1",
    type: "POST_COMMENT",
    actor: { id: "u1", name: "Lan Anh", username: "lananh", image: null, avatarId: null },
    actorCount: 1,
    post: { id: "p1", slug: "che-dau-do", label: "Chè đậu đỏ" },
    comment: null,
    reason: null,
    deletedPostLabel: null,
    readAt: null,
    createdAt: "2026-11-30T10:00:00.000Z",
    ...patch,
  };
}

describe("notificationHref", () => {
  it("bình luận, trả lời: tới khối bình luận của bài", () => {
    expect(notificationHref(item({}))).toBe("/bai-viet/che-dau-do#binh-luan");
    expect(notificationHref(item({ type: "COMMENT_REPLY" }))).toBe(
      "/bai-viet/che-dau-do#binh-luan",
    );
  });

  it("thích, ẩn bài: tới bài", () => {
    expect(notificationHref(item({ type: "POST_LIKE" }))).toBe("/bai-viet/che-dau-do");
    expect(notificationHref(item({ type: "POST_HIDDEN", actor: null }))).toBe(
      "/bai-viet/che-dau-do",
    );
  });

  it("lời mời kết bạn: tab Lời mời; được chấp nhận: hồ sơ người đó", () => {
    expect(notificationHref(item({ type: "FRIEND_REQUEST", post: null }))).toBe(
      "/ban-be?tab=loi-moi",
    );
    expect(notificationHref(item({ type: "FRIEND_ACCEPT", post: null }))).toBe("/u/lananh");
  });

  it("thiếu bài: về trang chủ", () => {
    expect(notificationHref(item({ post: null }))).toBe("/");
  });

  it("trưởng xóm xóa bài: không có chỗ để mở", () => {
    expect(
      notificationHref(
        item({ type: "POST_DELETED", actor: null, post: null, deletedPostLabel: "Chè đậu đỏ" }),
      ),
    ).toBeNull();
  });
});
