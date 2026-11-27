import { describe, expect, it } from "vitest";
import { myPostsHref } from "./my-posts-href";

describe("myPostsHref", () => {
  it("tab tất cả trang 1 là đường dẫn hồ sơ", () => {
    expect(myPostsHref("/u/lananh", "all")).toBe("/u/lananh");
  });

  it("tab đang ẩn ghi status, trang từ 2 ghi page", () => {
    expect(myPostsHref("/u/lananh", "hidden")).toBe("/u/lananh?status=ARCHIVED");
    expect(myPostsHref("/u/lananh", "all", 2)).toBe("/u/lananh?page=2");
    expect(myPostsHref("/u/lananh", "hidden", 3)).toBe("/u/lananh?status=ARCHIVED&page=3");
  });
});
