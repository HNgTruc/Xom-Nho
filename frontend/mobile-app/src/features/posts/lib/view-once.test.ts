import { describe, expect, it } from "vitest";
import { firstViewThisSession } from "./view-once";

describe("firstViewThisSession", () => {
  it("chỉ tính lần đầu mở mỗi bài trong phiên", () => {
    const seen = new Set<string>();
    expect(firstViewThisSession("p1", seen)).toBe(true);
    expect(firstViewThisSession("p1", seen)).toBe(false);
    expect(firstViewThisSession("p2", seen)).toBe(true);
  });
});
