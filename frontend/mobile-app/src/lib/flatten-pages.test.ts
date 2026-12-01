import { describe, expect, it } from "vitest";
import { flattenUniqueById, nextPageParam } from "./flatten-pages";

describe("flattenUniqueById", () => {
  it("gộp các trang theo thứ tự", () => {
    expect(flattenUniqueById([[{ id: "a" }, { id: "b" }], [{ id: "c" }]])).toEqual([
      { id: "a" },
      { id: "b" },
      { id: "c" },
    ]);
  });

  it("có bài mới chen vào lúc đang cuộn: bài bị đẩy sang trang sau không hiện hai lần", () => {
    const page1 = [
      { id: "p3", v: 1 },
      { id: "p2", v: 1 },
    ];
    const page2 = [
      { id: "p2", v: 2 },
      { id: "p1", v: 2 },
    ];
    expect(flattenUniqueById([page1, page2])).toEqual([
      { id: "p3", v: 1 },
      { id: "p2", v: 1 },
      { id: "p1", v: 2 },
    ]);
  });

  it("chưa có trang nào: mảng rỗng", () => {
    expect(flattenUniqueById([])).toEqual([]);
  });
});

describe("nextPageParam", () => {
  it("còn trang thì trả số trang kế, hết thì undefined", () => {
    expect(nextPageParam({ page: 1, totalPages: 3 })).toBe(2);
    expect(nextPageParam({ page: 3, totalPages: 3 })).toBeUndefined();
    expect(nextPageParam({ page: 1, totalPages: 0 })).toBeUndefined();
  });
});
