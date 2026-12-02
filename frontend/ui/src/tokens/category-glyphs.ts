/**
 * Nét vẽ biểu tượng danh mục (MASTER mục 6 "Biểu tượng danh mục"): lưới 24, nét 2, đầu nét và góc tròn như Lucide.
 * Chỉ là chuỗi `d` của `<path>` để web (`CategoryIcon` trong `components/`) và app (react-native-svg) vẽ cùng một
 * hình. Khóa phải khớp `CATEGORY_ICONS` trong `api/src/constants/category-icons.ts` (ui không import api).
 */
export const categoryGlyphs = {
  // Chén trà bốc khói
  tea: [
    "M4.5 11h12v2.25a6 6 0 0 1-12 0Z",
    "M16.5 12.25h1a2.4 2.4 0 0 1 0 4.8h-1.6",
    "M3.5 21.5h14",
    "M8.5 3c-1.3 1.3 1.3 2.7 0 4.5M12.5 3c-1.3 1.3 1.3 2.7 0 4.5",
  ],
  // Con chip, mạch bên trong uốn chữ S
  chip: [
    "M9 6h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z",
    "M10 2.75V6M14 2.75V6M10 18v3.25M14 18v3.25M2.75 10H6M2.75 14H6M18 10h3.25M18 14h3.25",
    "M10 14.5c0-2.5 4-2 4-5",
  ],
  // Quyển vở mở
  notebook: [
    "M12 7C10.2 5.6 7.4 5 4 5.3v13c3.4-.3 6.2.3 8 1.7 1.8-1.4 4.6-2 8-1.7v-13C16.6 5 13.8 5.6 12 7Z",
    "M12 7v13",
  ],
  // Trăng khuyết và một vì sao
  moon: ["M19.5 14.2A8 8 0 1 1 9.8 4.5a6.3 6.3 0 0 0 9.7 9.7Z", "M17.5 3v3.5M15.75 4.75h3.5"],
  // Bong bóng trò chuyện có dấu hỏi
  question: [
    "M12 3.5a8.5 8.5 0 1 1-4.25 15.86L3.5 20.5l1.14-4.25A8.5 8.5 0 0 1 12 3.5Z",
    "M9.6 9.8a2.5 2.5 0 0 1 4.85.8c0 1.6-2.45 2-2.45 3.6",
    "M12 17.2h.01",
  ],
} as const satisfies Record<string, readonly string[]>;

export type CategoryGlyphName = keyof typeof categoryGlyphs;

/** Khóa có nét vẽ không. Khóa lạ (biểu tượng mới mà app bản cũ chưa biết): nơi dùng hiện chấm màu thay thế. */
export function isCategoryGlyphName(value: string): value is CategoryGlyphName {
  return Object.hasOwn(categoryGlyphs, value);
}
