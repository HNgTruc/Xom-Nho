import { describe, expect, it } from "vitest";
import { parseSearchParams } from "../../../lib/search-params";
import { friendsHref, friendsPageSchema } from "./friends-tab";

describe("friendsHref", () => {
  it("tab bạn bè trang 1 là đường dẫn gọn", () => {
    expect(friendsHref("ban-be")).toBe("/ban-be");
  });

  it("ghi tab khác và trang từ 2 trở đi", () => {
    expect(friendsHref("loi-moi")).toBe("/ban-be?tab=loi-moi");
    expect(friendsHref("ban-be", 3)).toBe("/ban-be?page=3");
    expect(friendsHref("da-gui", 2)).toBe("/ban-be?tab=da-gui&page=2");
  });
});

describe("friendsPageSchema", () => {
  it("không có query thì tab bạn bè, trang 1", () => {
    expect(parseSearchParams(friendsPageSchema, {})).toEqual({ tab: "ban-be", page: 1 });
  });

  it("tab lạ hay trang sai thì về mặc định, giữ phần đúng", () => {
    expect(parseSearchParams(friendsPageSchema, { tab: "chan", page: "2" })).toEqual({
      tab: "ban-be",
      page: 2,
    });
    expect(parseSearchParams(friendsPageSchema, { tab: "da-gui", page: "-1" })).toEqual({
      tab: "da-gui",
      page: 1,
    });
  });
});
