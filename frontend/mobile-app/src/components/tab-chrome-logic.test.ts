import { describe, expect, it } from "vitest";
import { nextCollapsed, type ScrollTracker } from "./tab-chrome-logic";

const fresh = (): ScrollTracker => ({ lastY: 0, collapsed: false });

describe("nextCollapsed", () => {
  it("cuộn xuống quá 48 thì thu gọn", () => {
    const tracker = fresh();
    expect(nextCollapsed(tracker, 30)).toBeNull();
    expect(nextCollapsed(tracker, 60)).toBe(true);
  });

  it("đang thu gọn mà cuộn lên thì hiện đủ", () => {
    const tracker = { lastY: 400, collapsed: true };
    expect(nextCollapsed(tracker, 380)).toBe(false);
  });

  it("lệch dưới 6 thì bỏ qua, không đổi mốc", () => {
    const tracker = { lastY: 200, collapsed: false };
    expect(nextCollapsed(tracker, 204)).toBeNull();
    expect(tracker.lastY).toBe(200);
  });

  it("đã đúng trạng thái thì không báo đổi", () => {
    const tracker = { lastY: 200, collapsed: true };
    expect(nextCollapsed(tracker, 260)).toBeNull();
    expect(tracker.lastY).toBe(260);
  });

  it("gần đầu trang thì không thu gọn dù đang cuộn xuống", () => {
    const tracker = fresh();
    expect(nextCollapsed(tracker, 40)).toBeNull();
  });
});
