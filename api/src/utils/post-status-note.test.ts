import { describe, expect, it } from "vitest";
import { POST_STATUS_NOTES } from "../constants/messages.js";
import type { PostStatus } from "../constants/statuses.js";
import { isModeratedPost, postStatusNote } from "./post-status-note.js";

describe("postStatusNote", () => {
  it("bài đã đăng: không có câu nào", () => {
    expect(postStatusNote({ status: "PUBLISHED", rejectReason: null })).toBeNull();
  });

  it("bị trưởng xóm ẩn kèm lý do: nêu lý do, giữ nguyên dấu tiếng Việt", () => {
    expect(postStatusNote({ status: "ARCHIVED", rejectReason: "Trùng với bài của Đức" })).toBe(
      "Trưởng xóm đã ẩn bài này. Lý do: Trùng với bài của Đức",
    );
  });

  it("bị ẩn không lý do: câu chung", () => {
    expect(postStatusNote({ status: "ARCHIVED", rejectReason: null })).toBe(
      POST_STATUS_NOTES.ARCHIVED,
    );
  });

  it("bị từ chối: có hay không có lý do", () => {
    expect(postStatusNote({ status: "REJECTED", rejectReason: "Lạc đề" })).toBe(
      "Bài chưa được duyệt. Lý do: Lạc đề",
    );
    expect(postStatusNote({ status: "REJECTED", rejectReason: null })).toBe("Bài chưa được duyệt.");
  });

  it("bản nháp, chờ duyệt: câu theo trạng thái", () => {
    expect(postStatusNote({ status: "DRAFT", rejectReason: null })).toBe(POST_STATUS_NOTES.DRAFT);
    expect(postStatusNote({ status: "PENDING", rejectReason: null })).toBe(
      POST_STATUS_NOTES.PENDING,
    );
  });

  it("trạng thái lạ: dùng câu của bản nháp, không lỗi", () => {
    expect(postStatusNote({ status: "SCHEDULED" as PostStatus, rejectReason: null })).toBe(
      POST_STATUS_NOTES.DRAFT,
    );
  });
});

describe("isModeratedPost", () => {
  it("bị từ chối, hay bị ẩn kèm lý do: có", () => {
    expect(isModeratedPost({ status: "REJECTED", rejectReason: null })).toBe(true);
    expect(isModeratedPost({ status: "ARCHIVED", rejectReason: "Quảng cáo" })).toBe(true);
  });

  it("ẩn không lý do, nháp, đã đăng: không", () => {
    expect(isModeratedPost({ status: "ARCHIVED", rejectReason: null })).toBe(false);
    expect(isModeratedPost({ status: "DRAFT", rejectReason: null })).toBe(false);
    expect(isModeratedPost({ status: "PUBLISHED", rejectReason: null })).toBe(false);
  });
});
