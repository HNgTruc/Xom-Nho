import { describe, expect, it } from "vitest";
import type { NotificationItem } from "../types/notification.js";
import { notificationText } from "./notification-text.js";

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

describe("notificationText", () => {
  it("bình luận, trả lời có tên người và tên bài", () => {
    expect(notificationText(item({}))).toEqual({
      actorName: "Lan Anh",
      text: 'đã bình luận bài của bạn "Chè đậu đỏ".',
    });
    expect(notificationText(item({ type: "COMMENT_REPLY" })).text).toBe(
      'đã trả lời bình luận của bạn trong bài "Chè đậu đỏ".',
    );
  });

  it("thích gộp: một người, nhiều người", () => {
    expect(notificationText(item({ type: "POST_LIKE" })).text).toBe(
      'đã thích bài của bạn "Chè đậu đỏ".',
    );
    expect(notificationText(item({ type: "POST_LIKE", actorCount: 5 })).text).toBe(
      'và 4 người khác đã thích bài của bạn "Chè đậu đỏ".',
    );
  });

  it("kết bạn không nhắc bài", () => {
    expect(notificationText(item({ type: "FRIEND_REQUEST", post: null })).text).toBe(
      "đã gửi lời mời kết bạn.",
    );
  });

  it("trưởng xóm ẩn bài: không có tên người, có lý do", () => {
    expect(
      notificationText(item({ type: "POST_HIDDEN", actor: null, reason: "Quảng cáo" })),
    ).toEqual({
      actorName: null,
      text: 'Trưởng xóm đã ẩn bài của bạn "Chè đậu đỏ". Lý do: Quảng cáo',
    });
  });

  it("trưởng xóm xóa bài: lấy tên bài đã lưu, không có lý do", () => {
    expect(
      notificationText(
        item({ type: "POST_DELETED", actor: null, post: null, deletedPostLabel: "Chè đậu đỏ" }),
      ),
    ).toEqual({ actorName: null, text: 'Trưởng xóm đã xóa bài của bạn "Chè đậu đỏ".' });
  });

  it("loại thông báo lạ (app cũ gặp loại mới): câu chung, không lỗi", () => {
    const unknown = item({ type: "SOMETHING_NEW" as NotificationItem["type"] });
    expect(notificationText(unknown)).toEqual({
      actorName: null,
      text: "Bạn có một thông báo mới.",
    });
  });

  it("trưởng xóm xóa bài mà thiếu tên bài: câu vẫn đủ nghĩa", () => {
    expect(notificationText(item({ type: "POST_DELETED", actor: null, post: null })).text).toBe(
      "Trưởng xóm đã xóa bài của bạn.",
    );
  });
});
