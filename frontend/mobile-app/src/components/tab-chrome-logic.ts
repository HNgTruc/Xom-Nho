/** Cuộn quá mốc này mới được thu gọn (pages/mobile.md, "Điều hướng"). */
export const COLLAPSE_AFTER = 48;
/** Mỗi lần lệch ít hơn mốc này thì bỏ qua, để rung tay khi cuộn không làm thanh nhấp nháy. */
export const SCROLL_STEP = 6;

export interface ScrollTracker {
  /** Vị trí cuộn lần cuối được tính */
  lastY: number;
  collapsed: boolean;
}

/**
 * Sau một lần cuộn tới `y`: trả `true` (thu gọn) hay `false` (hiện đủ) khi cần đổi, `null` khi giữ nguyên.
 * Cập nhật `tracker.lastY` khi lệch đủ lớn. Cuộn xuống quá 48 thì thu gọn; cuộn lên (hay về gần đầu) thì hiện đủ.
 */
export function nextCollapsed(tracker: ScrollTracker, y: number): boolean | null {
  const delta = y - tracker.lastY;
  if (Math.abs(delta) < SCROLL_STEP) return null;
  tracker.lastY = y;
  const collapsed = delta > 0 && y > COLLAPSE_AFTER;
  return collapsed === tracker.collapsed ? null : collapsed;
}
