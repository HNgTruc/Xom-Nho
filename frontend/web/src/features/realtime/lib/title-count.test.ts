import { describe, expect, it } from "vitest";
import { titleWithCount } from "./title-count";

describe("titleWithCount", () => {
  it("thêm số vào đầu tiêu đề", () => {
    expect(titleWithCount("Tin nhắn | Xóm Nhỏ", 2)).toBe("(2) Tin nhắn | Xóm Nhỏ");
  });

  it("đổi số cũ, không chồng hai số", () => {
    expect(titleWithCount("(2) Tin nhắn | Xóm Nhỏ", 5)).toBe("(5) Tin nhắn | Xóm Nhỏ");
    expect(titleWithCount("(99+) Xóm Nhỏ", 3)).toBe("(3) Xóm Nhỏ");
  });

  it("0 thì bỏ số; quá 99 ghi 99+", () => {
    expect(titleWithCount("(4) Xóm Nhỏ", 0)).toBe("Xóm Nhỏ");
    expect(titleWithCount("Xóm Nhỏ", 120)).toBe("(99+) Xóm Nhỏ");
  });

  it("tiêu đề có ngoặc ở giữa (tên bài) không bị cắt nhầm", () => {
    expect(titleWithCount("Chè (đậu đỏ) | Xóm Nhỏ", 1)).toBe("(1) Chè (đậu đỏ) | Xóm Nhỏ");
  });
});
