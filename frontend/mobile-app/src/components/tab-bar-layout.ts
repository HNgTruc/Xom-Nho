import type { EdgeInsets } from "react-native-safe-area-context";

/** Kích thước thanh tab nổi (pages/mobile.md, "Điều hướng"). */
export const TAB_BAR = {
  height: 64,
  padding: 6,
  /** Cách hai mép màn hình */
  side: 12,
  /** Cách đáy tối thiểu */
  bottom: 20,
} as const;

/** Header của các tab: viên logo cao 44 + đệm 12 trên dưới. */
export const TAB_HEADER_HEIGHT = 68;

/** Thanh tab cách đáy 20, hoặc bằng vùng an toàn dưới (thanh vuốt về màn hình chính) nếu lớn hơn. */
export function tabBarBottom(insets: Pick<EdgeInsets, "bottom">): number {
  return Math.max(TAB_BAR.bottom, insets.bottom);
}

/** Đệm đáy cho danh sách trong tab: mục cuối không bị thanh tab che (≥ 100). */
export function tabContentBottomPadding(insets: Pick<EdgeInsets, "bottom">): number {
  return Math.max(100, tabBarBottom(insets) + TAB_BAR.height + 16);
}
