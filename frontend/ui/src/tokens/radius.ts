// MASTER mục 4. Chỉ ba mức bo góc, cộng `full` cho avatar.

export const radius = {
  /** Badge, ô nhập */
  sm: 6,
  /** Nút, thẻ */
  md: 10,
  /** Hộp thoại, bottom sheet */
  lg: 14,
  /** Tấm kính: thẻ bài, đầu trang, hồ sơ, khung bài viết (MASTER mục 4, đã có trong theme.css) */
  xl: 20,
  /** Khung lớn, form đăng nhập */
  "2xl": 28,
  full: 9999,
} as const;

export type RadiusToken = keyof typeof radius;
