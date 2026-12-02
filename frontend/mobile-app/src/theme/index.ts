import {
  type CategoryColor,
  categoryColors,
  colors,
  duration,
  easing,
  enterOffset,
  fontSize,
  fontWeight,
  glass,
  glassBlur,
  layout,
  prose,
  radius,
  space,
  stagger,
  statusColors,
  type StatusColor,
} from "@xom-nho/ui/tokens";

/**
 * Theme của app, đọc từ `@xom-nho/ui/tokens` để app và web luôn cùng một bộ màu.
 * Màn hình lấy màu qua `useTheme()` (theo chế độ sáng/tối của hệ thống), không viết mã màu cứng.
 */
export type ColorScheme = keyof typeof colors;
export type ThemeColors = (typeof colors)[ColorScheme];

export function getColors(scheme: ColorScheme | null | undefined): ThemeColors {
  return scheme === "dark" ? colors.dark : colors.light;
}

/**
 * Be Vietnam Pro (MASTER mục 3), nạp bằng `@expo-google-fonts/be-vietnam-pro` trong `app/_layout.tsx`. React Native
 * không chọn file font theo `fontWeight`: mỗi độ đậm là một `fontFamily` riêng, nên dùng `font.*` thay cho
 * `fontWeight`.
 */
export const fonts = {
  regular: "BeVietnamPro_400Regular",
  medium: "BeVietnamPro_500Medium",
  semibold: "BeVietnamPro_600SemiBold",
  bold: "BeVietnamPro_700Bold",
} as const satisfies Record<keyof typeof fontWeight, string>;

/** Độ đậm của chữ: `style={[text.base, font.semibold]}`. */
export const font = Object.fromEntries(
  Object.entries(fonts).map(([name, family]) => [name, { fontFamily: family }]),
) as { [K in keyof typeof fonts]: { fontFamily: (typeof fonts)[K] } };

/**
 * Thân bài viết: Lora (MASTER mục 3), nạp bằng `@expo-google-fonts/lora` trong `app/_layout.tsx` (chốt 2026-12-01).
 * Cỡ 17 / dòng 28 (`prose.mobile`, pages/mobile.md).
 */
export const readingFonts = {
  regular: "Lora_400Regular",
  italic: "Lora_400Regular_Italic",
  semibold: "Lora_600SemiBold",
} as const;

export const reading = {
  body: {
    fontSize: prose.mobile.size,
    lineHeight: prose.mobile.lineHeight,
    fontFamily: readingFonts.regular,
  },
  italic: { fontFamily: readingFonts.italic },
  semibold: { fontFamily: readingFonts.semibold },
} as const;

/** Cỡ chữ cho React Native: `fontSize` + `lineHeight` tính bằng dp, font thường (400). */
export const text = Object.fromEntries(
  Object.entries(fontSize).map(([name, value]) => [
    name,
    { fontSize: value.size, lineHeight: value.lineHeight, fontFamily: fonts.regular },
  ]),
) as {
  [K in keyof typeof fontSize]: { fontSize: number; lineHeight: number; fontFamily: string };
};

export type GlassColors = {
  [K in keyof typeof glass.light]: string;
};

/**
 * Token kính viết theo cú pháp CSS mới `rgb(9 9 11 / 0.68)` (dùng chung với web). React Native trên điện thoại đọc
 * được, nhưng react-native-web (bản web của app) thì không: đổi sang `rgba(9, 9, 11, 0.68)` để nơi nào cũng đọc được.
 * Đổi mọi chỗ trong chuỗi, kể cả trong `boxShadow`.
 */
export function toRgba(value: string): string {
  return value.replace(
    /rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)/g,
    (_match, r: string, g: string, b: string, a: string) => `rgba(${r}, ${g}, ${b}, ${a})`,
  );
}

function rgbaPalette(palette: (typeof glass)["light"] | (typeof glass)["dark"]): GlassColors {
  return Object.fromEntries(
    Object.entries(palette).map(([name, value]) => [name, toRgba(value)]),
  ) as GlassColors;
}

/** Các lớp kính (MASTER 2.4) theo chế độ sáng/tối, đã đổi sang cú pháp `rgba(...)`. */
export const glassColors: Record<ColorScheme, GlassColors> = {
  light: rgbaPalette(glass.light),
  dark: rgbaPalette(glass.dark),
};

/**
 * Kính khi bật "Giảm trong suốt" (iOS) hay tắt kính: khung thành `background`, tấm thành `card` đặc (MASTER mục
 * 2.4, "Dự phòng"). Nút kính thành nút viền đặc, viền `input` để vẫn thấy rõ.
 */
export function solidGlass(c: ThemeColors): GlassColors {
  return {
    shell: c.background,
    surface: c.card,
    strong: c.card,
    button: c.card,
    buttonHover: c.muted,
    primary: c.primary,
    primaryHover: c.primary,
    border: c.border,
    borderHover: c.input,
    shadow: "none",
    shadowHover: "none",
    shellShadow: "none",
  };
}

/** Ảnh nền ở chế độ tối giảm sáng 25% (MASTER 2.4): phủ đen 25% lên ảnh đã làm mờ. */
export const backdropDim = "rgba(0, 0, 0, 0.25)";

/**
 * Lớp phủ trên lưới ảnh, video của thẻ bài (MASTER mục 7 "Thẻ bài trong feed"): ô cuối "+N" phủ đen 55%, nút phát
 * tròn đen 60%. Chữ, biểu tượng trên đó dùng `colors.dark.foreground`.
 */
export const mediaOverlay = { more: "rgba(0, 0, 0, 0.55)", play: "rgba(0, 0, 0, 0.6)" } as const;

/** Lớp phủ sau bottom sheet, hộp thoại (pages/mobile.md, "Chế độ tối"): đen 50% khi sáng, 60% khi tối. */
export const sheetOverlay: Record<ColorScheme, string> = {
  light: "rgba(0, 0, 0, 0.5)",
  dark: "rgba(0, 0, 0, 0.6)",
};

/**
 * Cặp màu badge danh mục (MASTER 2.2) theo chế độ. Khóa màu lạ (backend thêm màu mới mà app đã cài chưa biết):
 * dùng `muted` / `foreground`, không lỗi. Màu chỉ là tín hiệu phụ, badge luôn kèm tên danh mục.
 */
export function categoryBadgeColors(key: string, scheme: ColorScheme): { fg: string; bg: string } {
  if (Object.hasOwn(categoryColors, key)) return categoryColors[key as CategoryColor][scheme];
  const c = getColors(scheme);
  return { fg: c.foreground, bg: c.muted };
}

/**
 * Cặp màu badge trạng thái bài (MASTER 2.3) theo chế độ: `draft`, `pending`, `published`, `rejected`, `hidden`.
 * Khóa lạ: màu của bản nháp. Badge trạng thái luôn kèm chữ và biểu tượng.
 */
export function statusBadgeColors(key: string, scheme: ColorScheme): { fg: string; bg: string } {
  const tone = Object.hasOwn(statusColors, key)
    ? statusColors[key as StatusColor]
    : statusColors.draft;
  return tone[scheme];
}

/** Chuyển động (MASTER mục 5): thời gian (ms), đường cong cho `Easing.bezier`, bậc hiện ra lần lượt. */
export const motion = { duration, easing, enterOffset, stagger } as const;

export { glassBlur, layout, radius, space };
